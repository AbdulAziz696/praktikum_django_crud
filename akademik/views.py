from django.core.paginator import Paginator
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.template.loader import render_to_string
from django.urls import reverse
from django.views.decorators.http import require_http_methods

from .forms import MahasiswaForm
from .models import Mahasiswa

STUDENTS_PER_PAGE = 5


def _is_ajax(request):
    return request.headers.get('X-Requested-With') == 'XMLHttpRequest'


def _get_mahasiswa_state(request):
    query = request.GET.get('q', '').strip()
    page_number = request.GET.get('page', 1)

    semua_mahasiswa = Mahasiswa.objects.order_by('nim', 'id')
    filtered = semua_mahasiswa
    if query:
        filtered = semua_mahasiswa.filter(
            Q(nim__icontains=query)
            | Q(nama__icontains=query)
            | Q(program_studi__icontains=query)
        )

    paginator = Paginator(filtered, STUDENTS_PER_PAGE)
    page_obj = paginator.get_page(page_number)

    return {
        'query': query,
        'page_obj': page_obj,
        'total_mahasiswa': semua_mahasiswa.count(),
        'total_prodi': semua_mahasiswa.values('program_studi').distinct().count(),
        'judul_halaman': 'Daftar Mahasiswa Aktif',
    }


def daftar_mahasiswa(request):
    state = _get_mahasiswa_state(request)

    if _is_ajax(request):
        return JsonResponse({
            'table_html': render_to_string(
                'akademik/partials/mahasiswa_table_body.html',
                {'page_obj': state['page_obj'], 'query': state['query']},
                request=request,
            ),
            'pagination_html': render_to_string(
                'partials/pagination.html',
                {'page_obj': state['page_obj'], 'item_label': 'mahasiswa'},
                request=request,
            ),
            'stats': {
                'total_mahasiswa': state['total_mahasiswa'],
                'total_prodi': state['total_prodi'],
            },
            'current_page': state['page_obj'].number,
        })

    context = {
        **state,
        'form': MahasiswaForm(),
    }
    return render(request, 'akademik/daftar_mahasiswa.html', context)


@require_http_methods(['GET'])
def detail_mahasiswa(request, pk):
    mhs = get_object_or_404(Mahasiswa, pk=pk)

    if _is_ajax(request):
        return JsonResponse({
            'id': mhs.id,
            'nim': mhs.nim,
            'nama': mhs.nama,
            'program_studi': mhs.program_studi,
            'edit_url': reverse('edit_mahasiswa', args=[mhs.id]),
            'detail_url': reverse('detail_mahasiswa', args=[mhs.id]),
        })

    return render(request, 'akademik/detail.html', {'mhs': mhs})


@require_http_methods(['GET', 'POST'])
def tambah_mahasiswa(request):
    if request.method == 'GET':
        return redirect('daftar_mahasiswa')

    form = MahasiswaForm(request.POST)
    if form.is_valid():
        mhs = form.save()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Mahasiswa "{mhs.nama}" berhasil ditambahkan.',
            })
        return redirect('daftar_mahasiswa')

    if _is_ajax(request):
        return JsonResponse({'ok': False, 'errors': form.errors}, status=400)
    return redirect('daftar_mahasiswa')


@require_http_methods(['GET', 'POST'])
def edit_mahasiswa(request, pk):
    mhs = get_object_or_404(Mahasiswa, pk=pk)

    if request.method == 'GET':
        if _is_ajax(request):
            return JsonResponse({
                'id': mhs.id,
                'nim': mhs.nim,
                'nama': mhs.nama,
                'program_studi': mhs.program_studi,
            })
        return redirect('daftar_mahasiswa')

    form = MahasiswaForm(request.POST, instance=mhs)
    if form.is_valid():
        updated = form.save()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Data "{updated.nama}" berhasil diperbarui.',
            })
        return redirect('daftar_mahasiswa')

    if _is_ajax(request):
        return JsonResponse({'ok': False, 'errors': form.errors}, status=400)
    return redirect('daftar_mahasiswa')


@require_http_methods(['GET', 'POST'])
def hapus_mahasiswa(request, pk):
    mhs = get_object_or_404(Mahasiswa, pk=pk)
    if request.method == 'POST':
        nama = mhs.nama
        mhs.delete()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Mahasiswa "{nama}" berhasil dihapus.',
            })
    return redirect('daftar_mahasiswa')

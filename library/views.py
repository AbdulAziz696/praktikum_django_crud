from django.core.paginator import Paginator
from django.db.models import Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.template.loader import render_to_string
from django.urls import reverse
from django.utils.formats import date_format
from django.views.decorators.http import require_http_methods

from .forms import BukuForm
from .models import Buku

BOOKS_PER_PAGE = 5


def _is_ajax(request):
    return request.headers.get('X-Requested-With') == 'XMLHttpRequest'


def _get_catalog_state(request):
    query = request.GET.get('q', '').strip()
    page_number = request.GET.get('page', 1)

    semua_buku = Buku.objects.all()
    filtered_buku = semua_buku
    if query:
        filtered_buku = semua_buku.filter(
            Q(judul_buku__icontains=query) | Q(penulis__icontains=query)
        )

    paginator = Paginator(filtered_buku, BOOKS_PER_PAGE)
    page_obj = paginator.get_page(page_number)
    latest_book = semua_buku.first()

    return {
        'query': query,
        'page_obj': page_obj,
        'buku_terbaru': semua_buku[:4],
        'total_buku': semua_buku.count(),
        'total_penulis': semua_buku.values('penulis').distinct().count(),
        'rilisan_terbaru': latest_book.judul_buku if latest_book else 'Belum ada',
        'rilisan_tahun': latest_book.tanggal_ditulis.strftime('%Y') if latest_book else '-',
    }


def katalog_buku(request):
    state = _get_catalog_state(request)

    if _is_ajax(request):
        return JsonResponse({
            'table_html': render_to_string(
                'library/partials/book_table_body.html',
                {'page_obj': state['page_obj'], 'query': state['query']},
                request=request,
            ),
            'pagination_html': render_to_string(
                'library/partials/book_pagination.html',
                {'page_obj': state['page_obj'], 'query': state['query']},
                request=request,
            ),
            'carousel_html': render_to_string(
                'library/partials/book_carousel.html',
                {'buku_terbaru': state['buku_terbaru']},
                request=request,
            ),
            'stats': {
                'total_buku': state['total_buku'],
                'total_penulis': state['total_penulis'],
                'rilisan_terbaru': state['rilisan_terbaru'],
                'rilisan_tahun': state['rilisan_tahun'],
            },
            'current_page': state['page_obj'].number,
        })

    context = {
        **state,
        'form': BukuForm(),
    }
    return render(request, 'library/index.html', context)


@require_http_methods(['GET', 'POST'])
def tambah_buku(request):
    if request.method == 'GET':
        return redirect('katalog_buku')

    form = BukuForm(request.POST, request.FILES)
    if form.is_valid():
        buku = form.save()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Buku "{buku.judul_buku}" berhasil ditambahkan.',
            })
        return redirect('katalog_buku')

    if _is_ajax(request):
        return JsonResponse({'ok': False, 'errors': form.errors}, status=400)
    return redirect('katalog_buku')


@require_http_methods(['GET'])
def detail_buku(request, pk):
    buku = get_object_or_404(Buku, pk=pk)

    if _is_ajax(request):
        return JsonResponse({
            'id': buku.id,
            'judul_buku': buku.judul_buku,
            'penulis': buku.penulis,
            'tanggal_ditulis': date_format(buku.tanggal_ditulis, 'd F Y'),
            'cover_url': buku.cover.url if buku.cover else '',
            'sinopsis': buku.sinopsis,
            'edit_url': reverse('edit_buku', args=[buku.id]),
            'detail_url': reverse('detail_buku', args=[buku.id]),
        })

    return render(request, 'library/detail.html', {'buku': buku})


@require_http_methods(['GET', 'POST'])
def edit_buku(request, pk):
    buku = get_object_or_404(Buku, pk=pk)

    if request.method == 'GET':
        if _is_ajax(request):
            return JsonResponse({
                'id': buku.id,
                'judul_buku': buku.judul_buku,
                'penulis': buku.penulis,
                'tanggal_ditulis': buku.tanggal_ditulis.strftime('%Y-%m-%d'),
                'cover_url': buku.cover.url if buku.cover else '',
                'sinopsis': buku.sinopsis,
            })
        return redirect('katalog_buku')

    form = BukuForm(request.POST, request.FILES, instance=buku)
    if form.is_valid():
        updated = form.save(commit=False)
        if request.POST.get('remove_cover') == '1' and 'cover' not in request.FILES:
            updated.cover = None
        updated.save()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Data "{updated.judul_buku}" berhasil diperbarui.',
            })
        return redirect('katalog_buku')

    if _is_ajax(request):
        return JsonResponse({'ok': False, 'errors': form.errors}, status=400)
    return redirect('katalog_buku')


@require_http_methods(['GET', 'POST'])
def hapus_buku(request, pk):
    buku = get_object_or_404(Buku, pk=pk)
    if request.method == 'POST':
        judul = buku.judul_buku
        buku.delete()
        if _is_ajax(request):
            return JsonResponse({
                'ok': True,
                'message': f'Buku "{judul}" berhasil dihapus.',
            })
    return redirect('katalog_buku')

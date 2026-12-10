import shutil
import tempfile
from datetime import date
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from PIL import Image

from .models import Buku

TEMP_MEDIA = tempfile.mkdtemp()


def _make_test_image(name='test_cover.png'):
    buf = BytesIO()
    Image.new('RGB', (40, 60), (20, 43, 77)).save(buf, format='PNG')
    buf.seek(0)
    return SimpleUploadedFile(name, buf.read(), content_type='image/png')


@override_settings(MEDIA_ROOT=TEMP_MEDIA)
class LibraryViewsTests(TestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(TEMP_MEDIA, ignore_errors=True)
    def setUp(self):
        for i in range(7):
            Buku.objects.create(
                judul_buku=f'Buku Uji {i + 1}',
                penulis=f'Penulis {i + 1}',
                tanggal_ditulis=date(2026, 11, 1 + i),
            )

    def test_katalog_page_renders_and_paginates(self):
        response = self.client.get(reverse('katalog_buku'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'Buku Uji 7')
        self.assertNotContains(response, 'Buku Uji 1')

    def test_ajax_search_and_pagination(self):
        res_page2 = self.client.get(
            reverse('katalog_buku'),
            {'page': 2},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(res_page2.status_code, 200)
        payload = res_page2.json()
        self.assertIn('Buku Uji 1', payload['table_html'])
        self.assertEqual(payload['current_page'], 2)

        res_search = self.client.get(
            reverse('katalog_buku'),
            {'q': 'Buku Uji 3'},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(res_search.status_code, 200)
        self.assertIn('Buku Uji 3', res_search.json()['table_html'])

    def test_ajax_crud_lifecycle(self):
        add_res = self.client.post(
            reverse('tambah_buku'),
            {
                'judul_buku': 'Buku Baru AJAX',
                'penulis': 'Tim Sains Data',
                'tanggal_ditulis': '2026-12-01',
                'sinopsis': 'Ringkasan uji baca buku.',
                'cover': _make_test_image(),
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(add_res.status_code, 200)
        self.assertTrue(add_res.json()['ok'])
        buku = Buku.objects.get(judul_buku='Buku Baru AJAX')
        self.assertTrue(bool(buku.cover))

        read_ajax = self.client.get(
            reverse('detail_buku', args=[buku.id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(read_ajax.status_code, 200)
        self.assertEqual(read_ajax.json()['sinopsis'], 'Ringkasan uji baca buku.')

        read_page = self.client.get(reverse('detail_buku', args=[buku.id]))
        self.assertEqual(read_page.status_code, 200)
        self.assertContains(read_page, 'Ringkasan uji baca buku.')

        edit_get = self.client.get(
            reverse('edit_buku', args=[buku.id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(edit_get.status_code, 200)
        self.assertEqual(edit_get.json()['judul_buku'], 'Buku Baru AJAX')

        edit_post = self.client.post(
            reverse('edit_buku', args=[buku.id]),
            {
                'judul_buku': 'Buku Baru Revisi',
                'penulis': 'Tim Sains Data',
                'tanggal_ditulis': '2026-12-02',
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(edit_post.status_code, 200)
        buku.refresh_from_db()
        self.assertEqual(buku.judul_buku, 'Buku Baru Revisi')
        # Existing cover must be preserved when no new file is uploaded
        self.assertTrue(bool(buku.cover))

        del_post = self.client.post(
            reverse('hapus_buku', args=[buku.id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(del_post.status_code, 200)
        self.assertFalse(Buku.objects.filter(id=buku.id).exists())

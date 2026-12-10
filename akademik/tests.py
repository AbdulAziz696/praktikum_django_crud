from django.test import TestCase
from django.urls import reverse

from .models import Mahasiswa


class AkademikViewsTests(TestCase):
    def setUp(self):
        for i in range(6):
            Mahasiswa.objects.create(
                nim=f'18424010{i + 1}',
                nama=f'Mahasiswa Uji {i + 1}',
                program_studi='Sains Data' if i % 2 == 0 else 'Teknik Informatika',
            )

    def test_daftar_mahasiswa_inherits_base_template_and_paginates(self):
        response = self.client.get(reverse('daftar_mahasiswa'))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, 'ULBI Sistem Kampus')
        self.assertContains(response, '26 November 2026')
        self.assertContains(response, 'Mahasiswa Uji 1')
        self.assertNotContains(response, 'Mahasiswa Uji 6')

    def test_ajax_search_and_pagination(self):
        res_page2 = self.client.get(
            reverse('daftar_mahasiswa'),
            {'page': 2},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(res_page2.status_code, 200)
        payload = res_page2.json()
        self.assertIn('Mahasiswa Uji 6', payload['table_html'])
        self.assertEqual(payload['current_page'], 2)

        res_search = self.client.get(
            reverse('daftar_mahasiswa'),
            {'q': '184240103'},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(res_search.status_code, 200)
        self.assertIn('Mahasiswa Uji 3', res_search.json()['table_html'])

    def test_ajax_crud_lifecycle(self):
        add_res = self.client.post(
            reverse('tambah_mahasiswa'),
            {
                'nim': '184240200',
                'nama': 'Dewi Anggraini',
                'program_studi': 'Sains Data',
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(add_res.status_code, 200)
        self.assertTrue(add_res.json()['ok'])
        mhs = Mahasiswa.objects.get(nim='184240200')

        dup_res = self.client.post(
            reverse('tambah_mahasiswa'),
            {
                'nim': '184240200',
                'nama': 'Duplikat NIM',
                'program_studi': 'Sains Data',
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(dup_res.status_code, 400)
        self.assertFalse(dup_res.json()['ok'])

        detail_ajax = self.client.get(
            reverse('detail_mahasiswa', args=[mhs.id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(detail_ajax.status_code, 200)
        self.assertEqual(detail_ajax.json()['nama'], 'Dewi Anggraini')

        detail_page = self.client.get(reverse('detail_mahasiswa', args=[mhs.id]))
        self.assertEqual(detail_page.status_code, 200)
        self.assertContains(detail_page, 'Dewi Anggraini')

        edit_post = self.client.post(
            reverse('edit_mahasiswa', args=[mhs.id]),
            {
                'nim': '184240200',
                'nama': 'Dewi Anggraini Putri',
                'program_studi': 'Bisnis Digital',
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(edit_post.status_code, 200)
        mhs.refresh_from_db()
        self.assertEqual(mhs.nama, 'Dewi Anggraini Putri')
        self.assertEqual(mhs.program_studi, 'Bisnis Digital')

        del_post = self.client.post(
            reverse('hapus_mahasiswa', args=[mhs.id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(del_post.status_code, 200)
        self.assertFalse(Mahasiswa.objects.filter(id=mhs.id).exists())

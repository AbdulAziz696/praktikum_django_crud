from django.db import models


class Buku(models.Model):
    cover = models.ImageField(upload_to='covers/', blank=True, null=True)
    judul_buku = models.CharField(max_length=150)
    penulis = models.CharField(max_length=100)
    tanggal_ditulis = models.DateField()
    sinopsis = models.TextField(blank=True, default='')

    class Meta:
        verbose_name = 'Buku'
        verbose_name_plural = 'Data Buku'
        ordering = ['-tanggal_ditulis', '-id']

    def __str__(self):
        return f'{self.judul_buku} - {self.penulis}'

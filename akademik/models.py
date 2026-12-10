from django.db import models

from django.db import models

class Mahasiswa(models.Model):
    nim = models.CharField(max_length=15, unique=True)
    nama = models.CharField(max_length=100)
    program_studi = models.CharField(max_length=100)

    class Meta:
        verbose_name = "Mahasiswa"
        verbose_name_plural = "Data Mahasiswa"

    def __str__(self):
        return f"{self.nim} - {self.nama}"

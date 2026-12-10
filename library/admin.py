from django.contrib import admin
from .models import Buku


@admin.register(Buku)
class BukuAdmin(admin.ModelAdmin):
    list_display = ('judul_buku', 'penulis', 'tanggal_ditulis')
    search_fields = ('judul_buku', 'penulis')

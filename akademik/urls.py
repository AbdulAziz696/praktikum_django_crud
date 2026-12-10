from django.urls import path
from . import views

urlpatterns = [
    path('', views.daftar_mahasiswa, name='daftar_mahasiswa'),
    path('mahasiswa/detail/<int:pk>/', views.detail_mahasiswa, name='detail_mahasiswa'),
    path('mahasiswa/tambah/', views.tambah_mahasiswa, name='tambah_mahasiswa'),
    path('mahasiswa/edit/<int:pk>/', views.edit_mahasiswa, name='edit_mahasiswa'),
    path('mahasiswa/hapus/<int:pk>/', views.hapus_mahasiswa, name='hapus_mahasiswa'),
]

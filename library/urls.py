from django.urls import path
from . import views

urlpatterns = [
    path('', views.katalog_buku, name='katalog_buku'),
    path('baca/<int:pk>/', views.detail_buku, name='detail_buku'),
    path('tambah/', views.tambah_buku, name='tambah_buku'),
    path('edit/<int:pk>/', views.edit_buku, name='edit_buku'),
    path('hapus/<int:pk>/', views.hapus_buku, name='hapus_buku'),
]

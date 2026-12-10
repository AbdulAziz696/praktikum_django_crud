from django import forms
from .models import Buku


class BukuForm(forms.ModelForm):
    class Meta:
        model = Buku
        fields = ['cover', 'judul_buku', 'penulis', 'tanggal_ditulis', 'sinopsis']
        widgets = {
            'cover': forms.FileInput(attrs={
                'class': 'form-input-file',
                'accept': 'image/*',
            }),
            'judul_buku': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Contoh: Pengantar Sains Data',
            }),
            'penulis': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Contoh: Dr. Rina Kartika',
            }),
            'tanggal_ditulis': forms.DateInput(
                attrs={
                    'class': 'form-input',
                    'type': 'date',
                },
                format='%Y-%m-%d',
            ),
            'sinopsis': forms.Textarea(attrs={
                'class': 'form-input form-textarea',
                'rows': 3,
                'placeholder': 'Tulis ringkasan atau cuplikan isi buku (opsional)...',
            }),
        }

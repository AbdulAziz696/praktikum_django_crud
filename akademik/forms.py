from django import forms
from .models import Mahasiswa


class MahasiswaForm(forms.ModelForm):
    class Meta:
        model = Mahasiswa
        fields = ['nim', 'nama', 'program_studi']
        widgets = {
            'nim': forms.TextInput(attrs={
                'class': 'form-input mono',
                'placeholder': 'Contoh: 184240006',
            }),
            'nama': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Masukkan nama lengkap mahasiswa...',
            }),
            'program_studi': forms.TextInput(attrs={
                'class': 'form-input',
                'placeholder': 'Contoh: Sains Data',
            }),
        }

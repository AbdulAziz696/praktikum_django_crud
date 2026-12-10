document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Sidebar Drawer
    const sidebar = document.getElementById('appSidebar');
    const sidebarToggle = document.getElementById('sidebarToggle');
    const sidebarBackdrop = document.getElementById('sidebarBackdrop');

    const closeSidebar = () => {
        if (!sidebar) return;
        sidebar.classList.remove('is-open');
        sidebarBackdrop?.classList.remove('is-open');
    };

    sidebarToggle?.addEventListener('click', () => {
        sidebar?.classList.toggle('is-open');
        sidebarBackdrop?.classList.toggle('is-open');
    });

    sidebarBackdrop?.addEventListener('click', closeSidebar);

    // 2. Toast Feedback
    const toastRegion = document.getElementById('toastRegion');
    const showToast = (message, type = 'success') => {
        if (!toastRegion) return;
        const item = document.createElement('div');
        item.className = `toast-item ${type === 'error' ? 'toast-error' : ''}`;
        item.textContent = message;
        toastRegion.appendChild(item);

        setTimeout(() => {
            item.classList.add('is-leaving');
            setTimeout(() => item.remove(), 220);
        }, 2800);
    };

    // 3. Modal Utilities
    const openModal = (modalEl) => {
        if (!modalEl) return;
        modalEl.hidden = false;
        requestAnimationFrame(() => modalEl.classList.add('is-visible'));
    };

    const closeModal = (modalEl) => {
        if (!modalEl || modalEl.hidden) return;
        modalEl.classList.remove('is-visible');
        setTimeout(() => {
            modalEl.hidden = true;
        }, 200);
    };

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
            closeModal(document.getElementById(btn.dataset.closeModal));
        });
    });

    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
        overlay.addEventListener('click', (event) => {
            if (event.target === overlay) closeModal(overlay);
        });
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') {
            closeSidebar();
            document.querySelectorAll('.modal-overlay:not([hidden])').forEach(closeModal);
        }
    });

    // 4. Carousel Controller (Supports Re-mount after AJAX CRUD)
    let carouselTimer = null;
    const initCarousel = () => {
        clearInterval(carouselTimer);
        const track = document.getElementById('carouselTrack');
        const dotsWrap = document.getElementById('carouselDots');
        const prevBtn = document.getElementById('prevSlide');
        const nextBtn = document.getElementById('nextSlide');
        if (!track || !dotsWrap || !prevBtn || !nextBtn) return;

        const slides = Array.from(track.children);
        const total = slides.length;
        let currentIndex = 0;

        dotsWrap.innerHTML = '';
        if (total <= 1) {
            prevBtn.disabled = true;
            nextBtn.disabled = true;
            return;
        }

        prevBtn.disabled = false;
        nextBtn.disabled = false;

        const dots = slides.map((_, idx) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = `carousel-dot ${idx === 0 ? 'is-active' : ''}`;
            dot.setAttribute('aria-label', `Slide ${idx + 1}`);
            dot.addEventListener('click', () => goTo(idx));
            dotsWrap.appendChild(dot);
            return dot;
        });

        const goTo = (index) => {
            currentIndex = (index + total) % total;
            track.style.transform = `translateX(-${currentIndex * 100}%)`;
            dots.forEach((dot, idx) => dot.classList.toggle('is-active', idx === currentIndex));
        };

        const resetAutoplay = () => {
            clearInterval(carouselTimer);
            carouselTimer = setInterval(() => goTo(currentIndex + 1), 6000);
        };

        prevBtn.onclick = () => {
            goTo(currentIndex - 1);
            resetAutoplay();
        };

        nextBtn.onclick = () => {
            goTo(currentIndex + 1);
            resetAutoplay();
        };

        const wrapper = track.closest('.carousel-wrapper');
        wrapper?.addEventListener('mouseenter', () => clearInterval(carouselTimer));
        wrapper?.addEventListener('mouseleave', resetAutoplay);

        resetAutoplay();
    };

    initCarousel();

    // 5. Shared Live Search + Skeleton Shimmer + Pagination Controller
    const createTableController = ({
        tableBody,
        skeletonRowHtml,
        onStatsUpdate,
        carouselMount,
        resetCardId,
    }) => {
        const paginationMount = document.getElementById('paginationMount');
        const searchInput = document.getElementById('liveSearchInput');
        const clearSearchBtn = document.getElementById('clearSearchBtn');
        if (!tableBody || !paginationMount || !searchInput) return null;

        const fetchUrl = tableBody.dataset.fetchUrl;
        let currentPage = Number(new URLSearchParams(window.location.search).get('page')) || 1;
        let searchTimer = null;
        let activeController = null;

        const syncClearBtn = () => {
            if (clearSearchBtn) {
                clearSearchBtn.hidden = searchInput.value.trim().length === 0;
            }
        };
        syncClearBtn();

        const renderSkeletonRows = (count = 5) => {
            tableBody.innerHTML = Array.from({ length: count }, () => skeletonRowHtml).join('');
        };

        const load = async ({ page = 1, refreshCarousel = false } = {}) => {
            if (activeController) activeController.abort();
            activeController = new AbortController();

            const query = searchInput.value.trim();
            const params = new URLSearchParams();
            if (query) params.set('q', query);
            if (page > 1) params.set('page', String(page));

            const targetUrl = params.toString() ? `${fetchUrl}?${params.toString()}` : fetchUrl;
            const startedAt = performance.now();
            renderSkeletonRows();

            try {
                const response = await fetch(targetUrl, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                    signal: activeController.signal,
                });
                if (!response.ok) throw new Error('Gagal memuat data');
                const data = await response.json();

                const elapsed = performance.now() - startedAt;
                if (elapsed < 170) {
                    await new Promise((resolve) => setTimeout(resolve, 170 - elapsed));
                }

                tableBody.innerHTML = data.table_html;
                paginationMount.innerHTML = data.pagination_html;
                onStatsUpdate?.(data.stats);
                currentPage = data.current_page || 1;

                if (refreshCarousel && carouselMount && data.carousel_html) {
                    carouselMount.innerHTML = data.carousel_html;
                    initCarousel();
                }

                window.history.replaceState({}, '', targetUrl);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    showToast('Gagal memuat data.', 'error');
                }
            }
        };

        searchInput.addEventListener('input', () => {
            syncClearBtn();
            clearTimeout(searchTimer);
            searchTimer = setTimeout(() => {
                currentPage = 1;
                load({ page: 1 });
            }, 220);
        });

        clearSearchBtn?.addEventListener('click', () => {
            searchInput.value = '';
            syncClearBtn();
            searchInput.focus();
            currentPage = 1;
            load({ page: 1 });
        });

        if (resetCardId) {
            document.getElementById(resetCardId)?.addEventListener('click', () => {
                if (searchInput.value.trim()) {
                    searchInput.value = '';
                    syncClearBtn();
                }
                load({ page: 1 });
            });
        }

        paginationMount.addEventListener('click', (event) => {
            const btn = event.target.closest('[data-page]');
            if (!btn || btn.disabled) return;
            const targetPage = Number(btn.dataset.page);
            if (!Number.isNaN(targetPage)) {
                load({ page: targetPage });
            }
        });

        return {
            reload: (opts = {}) => load({ page: currentPage, ...opts }),
        };
    };

    // 6. Shared AJAX Form Submit & Delete Modal Binding
    const bindAjaxForm = ({ form, submitBtn, errorBanner, modal, onSuccess }) => {
        form?.addEventListener('submit', async (event) => {
            event.preventDefault();
            submitBtn.classList.add('is-loading');
            submitBtn.disabled = true;
            if (errorBanner) errorBanner.hidden = true;

            try {
                const response = await fetch(form.action, {
                    method: 'POST',
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                    body: new FormData(form),
                });
                const data = await response.json();

                if (!response.ok || !data.ok) {
                    const firstErr = data.errors
                        ? Object.values(data.errors).flat()[0]
                        : 'Periksa kembali input Anda.';
                    if (errorBanner) {
                        errorBanner.textContent = firstErr;
                        errorBanner.hidden = false;
                    }
                    return;
                }

                closeModal(modal);
                showToast(data.message || 'Data berhasil disimpan.');
                await onSuccess?.();
            } catch {
                if (errorBanner) {
                    errorBanner.textContent = 'Terjadi kesalahan koneksi saat menyimpan data.';
                    errorBanner.hidden = false;
                }
            } finally {
                submitBtn.classList.remove('is-loading');
                submitBtn.disabled = false;
            }
        });
    };

    const bindDeleteModal = ({ onDeleted }) => {
        const deleteModal = document.getElementById('deleteModal');
        const deleteForm = document.getElementById('deleteForm');
        const deleteTitle = document.getElementById('deleteBookTitle');
        const confirmBtn = document.getElementById('confirmDeleteBtn');
        if (!deleteModal || !deleteForm) return null;

        deleteForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            confirmBtn.classList.add('is-loading');
            confirmBtn.disabled = true;

            try {
                const response = await fetch(deleteForm.action, {
                    method: 'POST',
                    headers: { 'X-Requested-With': 'XMLHttpRequest' },
                    body: new FormData(deleteForm),
                });
                const data = await response.json();

                if (response.ok && data.ok) {
                    closeModal(deleteModal);
                    showToast(data.message || 'Data berhasil dihapus.');
                    await onDeleted?.();
                } else {
                    showToast('Gagal menghapus data.', 'error');
                }
            } catch {
                showToast('Terjadi kesalahan koneksi.', 'error');
            } finally {
                confirmBtn.classList.remove('is-loading');
                confirmBtn.disabled = false;
            }
        });

        return (deleteBtn) => {
            deleteForm.action = deleteBtn.dataset.deleteUrl;
            deleteTitle.textContent = `"${deleteBtn.dataset.itemTitle || deleteBtn.dataset.bookTitle || 'data ini'}"`;
            openModal(deleteModal);
        };
    };

    const fetchJson = async (url) => {
        const res = await fetch(url, {
            headers: { 'X-Requested-With': 'XMLHttpRequest' },
        });
        if (!res.ok) throw new Error('Request failed');
        return res.json();
    };

    // 7. Page Mode A: Katalog Perpustakaan (library)
    const bookTableBody = document.getElementById('bookTableBody');
    if (bookTableBody) {
        const carouselMount = document.getElementById('carouselMount');
        const catalog = createTableController({
            tableBody: bookTableBody,
            carouselMount,
            resetCardId: 'cardTotalBuku',
            skeletonRowHtml: `
                <tr class="skeleton-row">
                    <td><div class="skeleton-box skeleton-cover"></div></td>
                    <td><div class="skeleton-box" style="width: 74%;"></div></td>
                    <td><div class="skeleton-box" style="width: 58%;"></div></td>
                    <td><div class="skeleton-box" style="width: 68%;"></div></td>
                    <td><div class="skeleton-box" style="width: 185px; height: 28px;"></div></td>
                </tr>
            `,
            onStatsUpdate: (stats) => {
                if (!stats) return;
                const elTotal = document.getElementById('statTotalBuku');
                const elPenulis = document.getElementById('statTotalPenulis');
                const elLatest = document.getElementById('statLatestBook');
                const elYear = document.getElementById('statLatestYear');
                if (elTotal) elTotal.textContent = stats.total_buku;
                if (elPenulis) elPenulis.textContent = stats.total_penulis;
                if (elLatest) {
                    elLatest.textContent = stats.rilisan_terbaru;
                    elLatest.title = stats.rilisan_terbaru;
                }
                if (elYear) elYear.textContent = stats.rilisan_tahun;
            },
        });

        const openDeleteConfirm = bindDeleteModal({
            onDeleted: () => catalog?.reload({ refreshCarousel: true }),
        });

        const bookModal = document.getElementById('bookModal');
        const bookForm = document.getElementById('bookForm');
        const bookModalTitle = document.getElementById('bookModalTitle');
        const bookModalSubtitle = document.getElementById('bookModalSubtitle');
        const submitBookBtn = document.getElementById('submitBookBtn');
        const submitBookText = document.getElementById('submitBookText');
        const modalErrorBanner = document.getElementById('modalErrorBanner');

        const titleInput = document.getElementById('id_judul_buku');
        const authorInput = document.getElementById('id_penulis');
        const dateInput = document.getElementById('id_tanggal_ditulis');
        const synopsisInput = document.getElementById('id_sinopsis');
        const coverInput = document.getElementById('id_cover');
        const coverPreviewImg = document.getElementById('coverPreviewImg');
        const coverPreviewEmpty = document.getElementById('coverPreviewEmpty');
        const clearCoverBtn = document.getElementById('clearCoverBtn');
        const removeCoverFlag = document.getElementById('removeCoverFlag');

        const setCoverPreview = (src) => {
            if (!coverPreviewImg || !coverPreviewEmpty) return;
            if (src) {
                coverPreviewImg.src = src;
                coverPreviewImg.hidden = false;
                coverPreviewEmpty.hidden = true;
                if (clearCoverBtn) clearCoverBtn.hidden = false;
            } else {
                coverPreviewImg.src = '';
                coverPreviewImg.hidden = true;
                coverPreviewEmpty.hidden = false;
                if (clearCoverBtn) clearCoverBtn.hidden = true;
            }
        };

        coverInput?.addEventListener('change', () => {
            const file = coverInput.files?.[0];
            if (file) {
                removeCoverFlag.value = '0';
                setCoverPreview(URL.createObjectURL(file));
            }
        });

        clearCoverBtn?.addEventListener('click', () => {
            if (coverInput) coverInput.value = '';
            removeCoverFlag.value = '1';
            setCoverPreview('');
        });

        const resetBookModal = () => {
            bookForm?.reset();
            removeCoverFlag.value = '0';
            if (modalErrorBanner) {
                modalErrorBanner.hidden = true;
                modalErrorBanner.textContent = '';
            }
            setCoverPreview('');
        };

        document.getElementById('openAddModalBtn')?.addEventListener('click', (event) => {
            resetBookModal();
            bookForm.action = event.currentTarget.dataset.addUrl;
            bookModalTitle.textContent = 'Tambah Buku Baru';
            bookModalSubtitle.textContent = 'Lengkapi informasi buku dan unggah gambar sampul.';
            submitBookText.textContent = 'Simpan Buku';
            openModal(bookModal);
            setTimeout(() => titleInput?.focus(), 80);
        });

        const readModal = document.getElementById('readModal');
        const readCoverImg = document.getElementById('readCoverImg');
        const readCoverEmpty = document.getElementById('readCoverEmpty');
        const readModalTitle = document.getElementById('readModalTitle');
        const readAuthor = document.getElementById('readAuthor');
        const readDate = document.getElementById('readDate');
        const readSynopsis = document.getElementById('readSynopsis');
        const readFullPageLink = document.getElementById('readFullPageLink');
        const readToEditBtn = document.getElementById('readToEditBtn');

        const openReadModal = async (readUrl) => {
            if (!readModal || !readUrl) return;
            try {
                const book = await fetchJson(readUrl);
                readModalTitle.textContent = book.judul_buku || '-';
                readAuthor.textContent = `Ditulis oleh ${book.penulis || '-'}`;
                readDate.textContent = book.tanggal_ditulis || '-';
                readSynopsis.textContent = book.sinopsis?.trim()
                    ? book.sinopsis
                    : 'Belum ada ringkasan untuk buku ini. Klik Edit Buku untuk menambahkan sinopsis.';

                if (book.cover_url) {
                    readCoverImg.src = book.cover_url;
                    readCoverImg.alt = `Sampul ${book.judul_buku}`;
                    readCoverImg.hidden = false;
                    readCoverEmpty.hidden = true;
                } else {
                    readCoverImg.src = '';
                    readCoverImg.hidden = true;
                    readCoverEmpty.hidden = false;
                }

                if (readFullPageLink) readFullPageLink.href = book.detail_url || readUrl;
                if (readToEditBtn) readToEditBtn.dataset.editUrl = book.edit_url || '';
                openModal(readModal);
            } catch {
                showToast('Gagal memuat pratinjau buku.', 'error');
            }
        };

        const openEditModal = async (editUrl) => {
            if (!editUrl) return;
            try {
                const book = await fetchJson(editUrl);
                resetBookModal();
                bookForm.action = editUrl;
                bookModalTitle.textContent = 'Edit Data Buku';
                bookModalSubtitle.textContent = 'Perbarui detail buku atau ganti sampul koleksi.';
                submitBookText.textContent = 'Simpan Perubahan';

                if (titleInput) titleInput.value = book.judul_buku || '';
                if (authorInput) authorInput.value = book.penulis || '';
                if (dateInput) dateInput.value = book.tanggal_ditulis || '';
                if (synopsisInput) synopsisInput.value = book.sinopsis || '';
                setCoverPreview(book.cover_url || '');

                openModal(bookModal);
                setTimeout(() => titleInput?.focus(), 80);
            } catch {
                showToast('Gagal mengambil detail buku.', 'error');
            }
        };

        readToEditBtn?.addEventListener('click', () => {
            const editUrl = readToEditBtn.dataset.editUrl;
            closeModal(readModal);
            setTimeout(() => openEditModal(editUrl), 180);
        });

        carouselMount?.addEventListener('click', (event) => {
            const readBtn = event.target.closest('[data-action="read"]');
            if (readBtn) openReadModal(readBtn.dataset.readUrl);
        });

        bookTableBody.addEventListener('click', (event) => {
            const readBtn = event.target.closest('[data-action="read"]');
            if (readBtn) return openReadModal(readBtn.dataset.readUrl);

            const editBtn = event.target.closest('[data-action="edit"]');
            if (editBtn) return openEditModal(editBtn.dataset.editUrl);

            const deleteBtn = event.target.closest('[data-action="delete"]');
            if (deleteBtn) openDeleteConfirm?.(deleteBtn);
        });

        bindAjaxForm({
            form: bookForm,
            submitBtn: submitBookBtn,
            errorBanner: modalErrorBanner,
            modal: bookModal,
            onSuccess: () => catalog?.reload({ refreshCarousel: true }),
        });
    }

    // 8. Page Mode B: Data Mahasiswa (akademik)
    const mahasiswaTableBody = document.getElementById('mahasiswaTableBody');
    if (mahasiswaTableBody) {
        const catalog = createTableController({
            tableBody: mahasiswaTableBody,
            resetCardId: 'cardResetMahasiswa',
            skeletonRowHtml: `
                <tr class="skeleton-row">
                    <td><div class="skeleton-box" style="width: 24px;"></div></td>
                    <td><div class="skeleton-box" style="width: 92px;"></div></td>
                    <td><div class="skeleton-box" style="width: 72%;"></div></td>
                    <td><div class="skeleton-box" style="width: 110px; height: 22px;"></div></td>
                    <td><div class="skeleton-box" style="width: 185px; height: 28px;"></div></td>
                </tr>
            `,
            onStatsUpdate: (stats) => {
                if (!stats) return;
                const elTotal = document.getElementById('statTotalMahasiswa');
                const elProdi = document.getElementById('statTotalProdi');
                if (elTotal) elTotal.textContent = stats.total_mahasiswa;
                if (elProdi) elProdi.textContent = stats.total_prodi;
            },
        });

        const openDeleteConfirm = bindDeleteModal({
            onDeleted: () => catalog?.reload(),
        });

        const mhsModal = document.getElementById('mahasiswaModal');
        const mhsForm = document.getElementById('mahasiswaForm');
        const mhsModalTitle = document.getElementById('mahasiswaModalTitle');
        const mhsModalSubtitle = document.getElementById('mahasiswaModalSubtitle');
        const submitMhsBtn = document.getElementById('submitMahasiswaBtn');
        const submitMhsText = document.getElementById('submitMahasiswaText');
        const mhsErrorBanner = document.getElementById('mahasiswaErrorBanner');

        const nimInput = document.getElementById('id_nim');
        const namaInput = document.getElementById('id_nama');
        const prodiInput = document.getElementById('id_program_studi');

        const resetMhsModal = () => {
            mhsForm?.reset();
            if (mhsErrorBanner) {
                mhsErrorBanner.hidden = true;
                mhsErrorBanner.textContent = '';
            }
        };

        document.getElementById('openAddMahasiswaBtn')?.addEventListener('click', (event) => {
            resetMhsModal();
            mhsForm.action = event.currentTarget.dataset.addUrl;
            mhsModalTitle.textContent = 'Tambah Mahasiswa';
            mhsModalSubtitle.textContent = 'Masukkan NIM, nama lengkap, dan program studi.';
            submitMhsText.textContent = 'Simpan Mahasiswa';
            openModal(mhsModal);
            setTimeout(() => nimInput?.focus(), 80);
        });

        const mhsReadModal = document.getElementById('mahasiswaReadModal');
        const mhsReadTitle = document.getElementById('mahasiswaReadTitle');
        const mhsReadAvatar = document.getElementById('readMhsAvatar');
        const mhsReadNim = document.getElementById('readMhsNim');
        const mhsReadProdi = document.getElementById('readMhsProdi');
        const mhsFullLink = document.getElementById('readMhsFullLink');
        const mhsToEditBtn = document.getElementById('readMhsToEditBtn');

        const openMhsReadModal = async (readUrl) => {
            if (!mhsReadModal || !readUrl) return;
            try {
                const mhs = await fetchJson(readUrl);
                mhsReadTitle.textContent = mhs.nama || '-';
                mhsReadAvatar.textContent = (mhs.nama || 'M').charAt(0).toUpperCase();
                mhsReadNim.textContent = mhs.nim || '-';
                mhsReadProdi.textContent = mhs.program_studi || '-';
                if (mhsFullLink) mhsFullLink.href = mhs.detail_url || readUrl;
                if (mhsToEditBtn) mhsToEditBtn.dataset.editUrl = mhs.edit_url || '';
                openModal(mhsReadModal);
            } catch {
                showToast('Gagal memuat detail mahasiswa.', 'error');
            }
        };

        const openMhsEditModal = async (editUrl) => {
            if (!editUrl) return;
            try {
                const mhs = await fetchJson(editUrl);
                resetMhsModal();
                mhsForm.action = editUrl;
                mhsModalTitle.textContent = 'Edit Data Mahasiswa';
                mhsModalSubtitle.textContent = 'Perbarui NIM, nama, atau program studi mahasiswa.';
                submitMhsText.textContent = 'Simpan Perubahan';

                if (nimInput) nimInput.value = mhs.nim || '';
                if (namaInput) namaInput.value = mhs.nama || '';
                if (prodiInput) prodiInput.value = mhs.program_studi || '';

                openModal(mhsModal);
                setTimeout(() => namaInput?.focus(), 80);
            } catch {
                showToast('Gagal mengambil data mahasiswa.', 'error');
            }
        };

        mhsToEditBtn?.addEventListener('click', () => {
            const editUrl = mhsToEditBtn.dataset.editUrl;
            closeModal(mhsReadModal);
            setTimeout(() => openMhsEditModal(editUrl), 180);
        });

        mahasiswaTableBody.addEventListener('click', (event) => {
            const readBtn = event.target.closest('[data-action="read"]');
            if (readBtn) return openMhsReadModal(readBtn.dataset.readUrl);

            const editBtn = event.target.closest('[data-action="edit"]');
            if (editBtn) return openMhsEditModal(editBtn.dataset.editUrl);

            const deleteBtn = event.target.closest('[data-action="delete"]');
            if (deleteBtn) openDeleteConfirm?.(deleteBtn);
        });

        bindAjaxForm({
            form: mhsForm,
            submitBtn: submitMhsBtn,
            errorBanner: mhsErrorBanner,
            modal: mhsModal,
            onSuccess: () => catalog?.reload(),
        });
    }
});

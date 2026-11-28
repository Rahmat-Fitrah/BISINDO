/**
 * SignTo3D — Translation Engine (Client-side)
 * 
 * Modul untuk mengirim teks ke API dan mengelola hasil terjemahan.
 * Didesain agar modul pemrosesan bisa diganti dengan model AI.
 */

class TranslationEngine {
    constructor(options = {}) {
        this.apiBase = options.apiBase || 'api';
        this.defaultLanguage = options.language || 'BISINDO';
        this.lastResult = null;
        this.isProcessing = false;

        // Callbacks
        this.onStatusChange = null;
        this.onError = null;
    }

    /**
     * Terjemahkan teks ke bahasa isyarat
     * @param {string} text - Teks yang akan diterjemahkan
     * @param {string} language - Kode bahasa isyarat (default: BISINDO)
     * @returns {Promise<Object>} Hasil terjemahan
     */
    async translate(text, language = null) {
        if (this.isProcessing) {
            throw new Error('Sedang memproses terjemahan sebelumnya.');
        }

        text = text.trim();
        if (!text) {
            throw new Error('Teks tidak boleh kosong.');
        }

        if (text.length > 500) {
            throw new Error('Teks terlalu panjang (maksimal 500 karakter).');
        }

        this.isProcessing = true;
        this._setStatus('processing', 'Memproses terjemahan...');

        try {
            const response = await fetch(`${this.apiBase}/translate.php?action=translate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    text: text,
                    language: language || this.defaultLanguage
                })
            });

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.message || 'Terjemahan gagal.');
            }

            this.lastResult = data.data;
            this.isProcessing = false;

            const status = data.data.status;
            if (status === 'completed') {
                this._setStatus('ready', `Animasi siap — ${data.data.translated_words}/${data.data.total_words} kata diterjemahkan`);
            } else if (status === 'partial') {
                this._setStatus('ready', `Sebagian diterjemahkan — ${data.data.translated_words}/${data.data.total_words} kata tersedia`);
            } else {
                this._setStatus('error', 'Tidak ada kata yang dapat diterjemahkan');
            }

            return data.data;

        } catch (error) {
            this.isProcessing = false;
            this._setStatus('error', error.message);
            
            if (this.onError) {
                this.onError(error);
            }
            throw error;
        }
    }

    /**
     * Ambil terjemahan dari riwayat
     */
    async getTranslation(id) {
        try {
            const response = await fetch(`${this.apiBase}/translate.php?action=get&id=${id}`);
            const data = await response.json();

            if (!data.success) {
                throw new Error(data.message);
            }

            this.lastResult = data.data;
            return data.data;
        } catch (error) {
            if (this.onError) this.onError(error);
            throw error;
        }
    }

    /**
     * Cari di kamus
     */
    async searchDictionary(query, language = null) {
        try {
            const lang = language || this.defaultLanguage;
            const response = await fetch(
                `${this.apiBase}/dictionary.php?action=search&q=${encodeURIComponent(query)}&language=${lang}`
            );
            const data = await response.json();
            return data.success ? data.data : [];
        } catch (error) {
            console.error('Dictionary search failed:', error);
            return [];
        }
    }

    /**
     * Ambil daftar kamus
     */
    async getDictionary(language = null, category = '', page = 1) {
        try {
            const lang = language || this.defaultLanguage;
            let url = `${this.apiBase}/dictionary.php?action=list&language=${lang}&page=${page}`;
            if (category) url += `&category=${encodeURIComponent(category)}`;

            const response = await fetch(url);
            const data = await response.json();
            return data.success ? data : { data: [], pagination: {} };
        } catch (error) {
            console.error('Dictionary fetch failed:', error);
            return { data: [], pagination: {} };
        }
    }

    /**
     * Ambil kategori kamus
     */
    async getCategories(language = null) {
        try {
            const lang = language || this.defaultLanguage;
            const response = await fetch(`${this.apiBase}/dictionary.php?action=categories&language=${lang}`);
            const data = await response.json();
            return data.success ? data.data : [];
        } catch (error) {
            return [];
        }
    }

    /**
     * Ambil detail entri kamus
     */
    async getDictionaryEntry(id) {
        try {
            const response = await fetch(`${this.apiBase}/dictionary.php?action=get&id=${id}`);
            const data = await response.json();
            return data.success ? data.data : null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Ambil bahasa isyarat yang tersedia
     */
    async getLanguages() {
        try {
            const response = await fetch(`${this.apiBase}/dictionary.php?action=languages`);
            const data = await response.json();
            return data.success ? data.data : [];
        } catch (error) {
            return [];
        }
    }

    /**
     * Ekstrak urutan animasi dari hasil terjemahan
     */
    getAnimationSequence() {
        if (!this.lastResult || !this.lastResult.animation_sequence) return [];
        return this.lastResult.animation_sequence;
    }

    /**
     * Hitung total durasi animasi
     */
    getTotalDuration() {
        const sequence = this.getAnimationSequence();
        let total = 0;
        for (const item of sequence) {
            if (item.status === 'mapped' && item.animation) {
                total += item.animation.duration_ms;
            }
        }
        return total;
    }

    _setStatus(type, message) {
        if (this.onStatusChange) {
            this.onStatusChange(type, message);
        }
    }
}

// Export
window.TranslationEngine = TranslationEngine;

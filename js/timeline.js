/**
 * SignTo3D — Timeline Controller
 * 
 * Mengelola timeline animasi dengan segment per kata/gerakan.
 */

class TimelineController {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.segments = [];
        this.activeIndex = -1;
        this.onSegmentClick = null;
    }

    /**
     * Bangun timeline dari hasil terjemahan
     */
    build(animationSequence) {
        if (!this.container) return;

        this.container.innerHTML = '';
        this.segments = [];
        this.activeIndex = -1;

        if (!animationSequence || animationSequence.length === 0) {
            this.container.innerHTML = '<div class="empty-timeline">Belum ada data animasi</div>';
            return;
        }

        animationSequence.forEach((item, index) => {
            const segment = document.createElement('div');
            segment.className = `timeline-segment ${item.status}`;
            segment.dataset.index = index;

            const wordSpan = document.createElement('span');
            wordSpan.className = 'word';
            wordSpan.textContent = item.word;
            segment.appendChild(wordSpan);

            if (item.status === 'mapped' && item.animation) {
                const durationSpan = document.createElement('span');
                durationSpan.className = 'duration';
                durationSpan.textContent = `${(item.animation.duration_ms / 1000).toFixed(1)}s`;
                segment.appendChild(durationSpan);
            } else {
                const statusSpan = document.createElement('span');
                statusSpan.className = 'duration';
                statusSpan.textContent = '—';
                segment.appendChild(statusSpan);
            }

            segment.addEventListener('click', () => {
                if (item.status === 'mapped' && this.onSegmentClick) {
                    this.onSegmentClick(index, item);
                }
            });

            // Tooltip
            if (item.status === 'unmapped') {
                segment.title = `Gerakan untuk "${item.word}" belum tersedia`;
            } else if (item.description) {
                segment.title = item.description;
            }

            this.container.appendChild(segment);
            this.segments.push(segment);
        });
    }

    /**
     * Set segment aktif
     */
    setActive(index) {
        // Remove previous active
        if (this.activeIndex >= 0 && this.activeIndex < this.segments.length) {
            this.segments[this.activeIndex].classList.remove('active');
        }

        this.activeIndex = index;

        if (index >= 0 && index < this.segments.length) {
            this.segments[index].classList.add('active');
            
            // Scroll into view
            this.segments[index].scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
                inline: 'center'
            });
        }
    }

    /**
     * Update progress visual pada segment
     */
    updateProgress(index, progress) {
        if (index >= 0 && index < this.segments.length) {
            const segment = this.segments[index];
            const pct = Math.min(100, progress * 100);
            segment.style.background = `linear-gradient(90deg, rgba(59, 130, 246, 0.2) ${pct}%, rgba(255,255,255,0.05) ${pct}%)`;
        }
    }

    /**
     * Reset semua segment
     */
    reset() {
        this.segments.forEach(seg => {
            seg.classList.remove('active');
            seg.style.background = '';
        });
        this.activeIndex = -1;
    }

    /**
     * Bersihkan timeline
     */
    clear() {
        if (this.container) {
            this.container.innerHTML = '';
        }
        this.segments = [];
        this.activeIndex = -1;
    }
}

// Export
window.TimelineController = TimelineController;

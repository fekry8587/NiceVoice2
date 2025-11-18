// app.js - محسن الصوت المتكامل
class AudioEnhancer {
    constructor() {
        this.audioContext = null;
        this.mediaRecorder = null;
        this.audioChunks = [];
        this.stream = null;
        this.audioBlob = null;
        this.analyser = null;
        this.isRecording = false;
        this.visualizer = null;
        this.enhancementSettings = {
            noiseReduction: 70,
            tone: 0,
            clarity: 50,
            preset: 'voice'
        };

        this.initializeElements();
        this.setupEventListeners();
        this.setupVisualizer();
        this.setupDirectionProtection();
    }

    initializeElements() {
        // العناصر الرئيسية
        this.startBtn = document.getElementById('startBtn');
        this.stopBtn = document.getElementById('stopBtn');
        this.playBtn = document.getElementById('playBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.status = document.getElementById('status');
        this.audioPlayer = document.getElementById('audioPlayer');

        // عناصر التحكم
        this.noiseReduction = document.getElementById('noiseReduction');
        this.toneControl = document.getElementById('toneControl');
        this.clarityControl = document.getElementById('clarity');
        this.presetButtons = document.querySelectorAll('.preset-btn');

        // عناصر القيم
        this.noiseValue = document.getElementById('noiseValue');
        this.toneValue = document.getElementById('toneValue');
        this.clarityValue = document.getElementById('clarityValue');
        this.qualityMetric = document.getElementById('qualityMetric');
        this.noiseMetric = document.getElementById('noiseMetric');
    }

    setupEventListeners() {
        // أزرار التحكم الرئيسية
        this.startBtn.addEventListener('click', () => this.startRecording());
        this.stopBtn.addEventListener('click', () => this.stopRecording());
        this.playBtn.addEventListener('click', () => this.playAudio());
        this.downloadBtn.addEventListener('click', () => this.downloadAudio());

        // عناصر التحكم في الجودة
        this.noiseReduction.addEventListener('input', (e) => this.updateNoiseReduction(e.target.value));
        this.toneControl.addEventListener('input', (e) => this.updateTone(e.target.value));
        this.clarityControl.addEventListener('input', (e) => this.updateClarity(e.target.value));

        // أزرار النمط المسبق
        this.presetButtons.forEach(btn => {
            btn.addEventListener('click', (e) => this.applyPreset(e.target.dataset.preset));
        });
    }

    setupDirectionProtection() {
        // حماية اتجاه النص من التغيير التلقائي
        this.protectTextDirection();

        // مراقبة أي تغييرات في DOM لمنع تغيير الاتجاه
        const observer = new MutationObserver(() => {
            this.protectTextDirection();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        // حماية إضافية دورية
        setInterval(() => {
            this.protectTextDirection();
        }, 500);
    }

    protectTextDirection() {
        // التأكد من بقاء جميع العناصر بالاتجاه الصحيح
        const elementsToProtect = [
            '.btn', '.btn-text', '.control-label', '.panel-title',
            '.status-indicator', '.metric-label', '.header', '.footer',
            '.preset-btn', '.control-panel', '.visualization', '.main-card'
        ];

        elementsToProtect.forEach(selector => {
            document.querySelectorAll(selector).forEach(el => {
                el.style.direction = 'rtl';
                el.style.textAlign = 'right';
            });
        });

        // التأكد من أن الأزرار تحافظ على النص العربي
        const buttonTexts = {
            'startBtn': 'بدء التسجيل',
            'stopBtn': 'إيقاف التسجيل',
            'playBtn': 'تشغيل الصوت',
            'downloadBtn': 'تحميل المقطع'
        };

        Object.keys(buttonTexts).forEach(btnId => {
            const btn = document.getElementById(btnId);
            if (btn) {
                const textSpan = btn.querySelector('.btn-text');
                if (textSpan && textSpan.textContent !== buttonTexts[btnId]) {
                    textSpan.textContent = buttonTexts[btnId];
                }
            }
        });
    }

    async startRecording() {
        try {
            this.updateStatus('جاري التحضير للتسجيل...', 'status-idle');

            // الحصول على الصوت من الميكروفون
            this.stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1,
                    sampleRate: 44100
                }
            });

            // إنشاء سياق الصوت
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // إعداد سلسلة المعالجة
            const source = this.audioContext.createMediaStreamSource(this.stream);
            const destination = this.audioContext.createMediaStreamDestination();

            // تطبيق التحسينات
            this.applyAudioEnhancements(source, destination);

            // إعداد التسجيل
            this.mediaRecorder = new MediaRecorder(destination.stream, {
                mimeType: 'audio/webm;codecs=opus'
            });

            this.audioChunks = [];

            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.audioChunks.push(event.data);
                }
            };

            this.mediaRecorder.onstop = () => {
                this.audioBlob = new Blob(this.audioChunks, { type: 'audio/webm' });
                const audioUrl = URL.createObjectURL(this.audioBlob);
                this.audioPlayer.src = audioUrl;

                this.playBtn.disabled = false;
                this.downloadBtn.disabled = false;
                this.updateStatus('✅ جاهز للتشغيل والتحميل!', 'status-ready');
                this.isRecording = false;

                // حماية الاتجاه بعد التحديث
                this.protectTextDirection();
            };

            // بدء التسجيل
            this.mediaRecorder.start(100);
            this.startBtn.disabled = true;
            this.stopBtn.disabled = false;
            this.isRecording = true;

            this.updateStatus('🔴 التسجيل جاري...', 'status-recording');
            this.startVisualizer();

        } catch (error) {
            this.updateStatus('❌ خطأ: ' + error.message, 'status-idle');
            console.error('Error starting recording:', error);
        }
    }

    stopRecording() {
        if (this.mediaRecorder && this.isRecording) {
            this.mediaRecorder.stop();
            this.stream.getTracks().forEach(track => track.stop());
            this.startBtn.disabled = false;
            this.stopBtn.disabled = true;
            this.isRecording = false;
            this.stopVisualizer();

            // حماية الاتجاه بعد الإيقاف
            setTimeout(() => this.protectTextDirection(), 100);
        }
    }

    playAudio() {
        if (this.audioPlayer.src) {
            this.audioPlayer.play();
            this.updateStatus('▶️ تشغيل الصوت...', 'status-ready');
        }
    }

    downloadAudio() {
        if (this.audioBlob) {
            const url = URL.createObjectURL(this.audioBlob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;

            // إنشاء اسم ملف بتاريخ ووقت التسجيل
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            a.download = `صوت-محسن-${timestamp}.webm`;

            document.body.appendChild(a);
            a.click();

            // التنظيف
            setTimeout(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }, 100);

            this.updateStatus('📥 جاري تحميل المقطع...', 'status-ready');
        }
    }

    applyAudioEnhancements(source, destination) {
        // تنظيف أي توصيلات سابقة
        if (source.numberOfOutputs > 0) {
            source.disconnect();
        }

        // 1. مرشح إزالة الترددات المنخفضة (Low-cut)
        const lowCut = this.audioContext.createBiquadFilter();
        lowCut.type = 'highpass';
        lowCut.frequency.value = 80 + (this.enhancementSettings.noiseReduction * 0.5);

        // 2. ضاغط ديناميكي
        const compressor = this.audioContext.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 10;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.250;

        // 3. الإكوالايزر المتقدم
        const eqLow = this.audioContext.createBiquadFilter();
        eqLow.type = 'lowshelf';
        eqLow.frequency.value = 200;
        eqLow.gain.value = this.enhancementSettings.tone > 0 ? this.enhancementSettings.tone * 0.5 : this.enhancementSettings.tone * 0.3;

        const eqMid = this.audioContext.createBiquadFilter();
        eqMid.type = 'peaking';
        eqMid.frequency.value = 1500;
        eqMid.gain.value = this.enhancementSettings.clarity / 20;
        eqMid.Q.value = 1;

        const eqHigh = this.audioContext.createBiquadFilter();
        eqHigh.type = 'highshelf';
        eqHigh.frequency.value = 4000;
        eqHigh.gain.value = this.enhancementSettings.tone > 0 ? this.enhancementSettings.tone * 0.8 : this.enhancementSettings.tone * 0.5;

        // 4. De-esser لتقليل الصفير
        const deesser = this.audioContext.createBiquadFilter();
        deesser.type = 'peaking';
        deesser.frequency.value = 6000;
        deesser.gain.value = -3 - (Math.abs(this.enhancementSettings.tone) * 0.2);
        deesser.Q.value = 2;

        // 5. Analyser للتصور البصري
        this.analyser = this.audioContext.createAnalyser();
        this.analyser.fftSize = 256;
        this.analyser.smoothingTimeConstant = 0.8;

        // توصيل سلسلة المعالجة
        source.connect(lowCut);
        lowCut.connect(compressor);
        compressor.connect(eqLow);
        eqLow.connect(eqMid);
        eqMid.connect(eqHigh);
        eqHigh.connect(deesser);
        deesser.connect(this.analyser);
        this.analyser.connect(destination);

        return destination;
    }

    updateNoiseReduction(value) {
        this.enhancementSettings.noiseReduction = parseInt(value);
        this.noiseValue.textContent = value + '%';
        this.noiseMetric.textContent = value + '%';
        this.updateQualityMetrics();
    }

    updateTone(value) {
        this.enhancementSettings.tone = parseInt(value);
        const tones = ['عميق جداً', 'عميق', 'محايد', 'ناعم', 'ناعم جداً'];
        this.toneValue.textContent = tones[parseInt(value) + 2] || 'محايد';
        this.updateQualityMetrics();
    }

    updateClarity(value) {
        this.enhancementSettings.clarity = parseInt(value);
        this.clarityValue.textContent = value + '%';
        this.updateQualityMetrics();
    }

    applyPreset(preset) {
        // تحديث الأزرار النشطة
        this.presetButtons.forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.preset === preset) {
                btn.classList.add('active');
            }
        });

        this.enhancementSettings.preset = preset;

        switch (preset) {
            case 'voice':
                this.noiseReduction.value = 80;
                this.toneControl.value = 1;
                this.clarityControl.value = 70;
                break;
            case 'music':
                this.noiseReduction.value = 40;
                this.toneControl.value = 0;
                this.clarityControl.value = 60;
                break;
            case 'broadcast':
                this.noiseReduction.value = 90;
                this.toneControl.value = 2;
                this.clarityControl.value = 80;
                break;
            case 'custom':
                // الاحتفاظ بالإعدادات الحالية
                break;
        }

        // تحديث الواجهة
        this.updateNoiseReduction(this.noiseReduction.value);
        this.updateTone(this.toneControl.value);
        this.updateClarity(this.clarityControl.value);
    }

    updateStatus(message, className) {
        this.status.textContent = message;
        this.status.className = 'status-indicator ' + className;

        // التأكد من بقاء النص بالعربية والاتجاه الصحيح
        this.status.style.direction = 'rtl';
        this.status.style.textAlign = 'right';
    }

    updateQualityMetrics() {
        const quality = Math.min(100,
            40 +
            (this.enhancementSettings.noiseReduction * 0.3) +
            (Math.abs(this.enhancementSettings.tone) * 2) +
            (this.enhancementSettings.clarity * 0.4)
        );

        this.qualityMetric.textContent = Math.round(quality) + '%';
    }

    setupVisualizer() {
        const canvas = document.getElementById('visualizer');
        this.visualizer = canvas.getContext('2d');
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
    }

    startVisualizer() {
        if (!this.analyser) return;

        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        const canvas = document.getElementById('visualizer');
        const ctx = this.visualizer;

        const draw = () => {
            if (!this.isRecording) return;

            requestAnimationFrame(draw);

            this.analyser.getByteFrequencyData(dataArray);

            ctx.fillStyle = '#1a1a2e';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const barWidth = (canvas.width / bufferLength) * 2.5;
            let barHeight;
            let x = 0;

            // رسم الموجة
            ctx.beginPath();
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#4cc9f0';

            const sliceWidth = canvas.width / bufferLength;
            let y = canvas.height / 2;

            for (let i = 0; i < bufferLength; i++) {
                const v = dataArray[i] / 128.0;
                const adjustedY = v * canvas.height / 2;

                if (i === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y + adjustedY);
                }

                x += sliceWidth;
            }

            ctx.lineTo(canvas.width, canvas.height / 2);
            ctx.stroke();

            // رسم الأشرطة
            for (let i = 0; i < bufferLength; i++) {
                barHeight = dataArray[i] / 2;

                const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
                gradient.addColorStop(0, '#4361ee');
                gradient.addColorStop(1, '#4cc9f0');

                ctx.fillStyle = gradient;
                ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

                x += barWidth + 1;
            }
        };

        draw();
    }

    stopVisualizer() {
        const canvas = document.getElementById('visualizer');
        const ctx = this.visualizer;
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
}

// تهيئة التطبيق عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    new AudioEnhancer();
    console.log('🎵 محسن الصوت جاهز للعمل!');
});

// إضافة تأثيرات للواجهة
document.addEventListener('DOMContentLoaded', () => {
    // تأثيرات دخول للعناصر
    const elements = document.querySelectorAll('.control-group, .action-buttons, .visualization');
    elements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        setTimeout(() => {
            el.style.transition = 'all 0.5s ease';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, index * 100);
    });
});
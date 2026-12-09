const circle = document.querySelector('.progress-ring__circle');
const radius = circle.r.baseVal.value;
const circumference = radius * 2 * Math.PI;

circle.style.strokeDasharray = `${circumference} ${circumference}`;
circle.style.strokeDashoffset = 0;

const timeText = document.getElementById('time-text');
const setupControls = document.getElementById('setup-controls');
const runningControls = document.getElementById('running-controls');
const startBtn = document.getElementById('start-btn');
const stopBtn = document.getElementById('stop-btn');
const customTimeInput = document.getElementById('custom-time');
const timeBtns = document.querySelectorAll('.time-btn');

let totalTime = 45; // default
let timeRemaining = 0;
let timerInterval = null;
let endTime = 0;

// Audio Context for beeps
let audioCtx = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playBeep() {
    if (!audioCtx) return;
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.1);
}

function speak(text) {
    if ('speechSynthesis' in window) {
        // Cancel any ongoing speech to ensure timely delivery
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text.toString());
        utterance.rate = 1.2; // Slightly faster
        window.speechSynthesis.speak(utterance);
    }
}

function setProgress(percent) {
    const offset = circumference - percent / 100 * circumference;
    circle.style.strokeDashoffset = offset;
    
    // Change color when low on time
    if (percent < 20) {
        circle.style.stroke = '#e74c3c'; // Red
    } else if (percent < 50) {
        circle.style.stroke = '#f1c40f'; // Yellow
    } else {
        circle.style.stroke = '#3498db'; // Blue
    }
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

function updateDisplay(secondsLeft) {
    timeText.textContent = formatTime(secondsLeft);
    const percent = (secondsLeft / totalTime) * 100;
    setProgress(percent);
}

// Handle time selection
timeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        timeBtns.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        totalTime = parseInt(btn.dataset.time);
        customTimeInput.value = totalTime;
        updateDisplay(totalTime);
    });
});

customTimeInput.addEventListener('change', () => {
    timeBtns.forEach(b => b.classList.remove('selected'));
    let val = parseInt(customTimeInput.value);
    if (isNaN(val) || val < 30) val = 30;
    if (val > 120) val = 120;
    customTimeInput.value = val;
    totalTime = val;
    updateDisplay(totalTime);
});

// Initial display setup
updateDisplay(totalTime);

function startTimer() {
    initAudio(); // Initialize audio context on user gesture
    
    totalTime = parseInt(customTimeInput.value);
    if (isNaN(totalTime) || totalTime <= 0) return;
    
    setupControls.classList.add('hidden');
    runningControls.classList.remove('hidden');
    
    endTime = Date.now() + totalTime * 1000;
    timeRemaining = totalTime;
    
    updateDisplay(timeRemaining);
    speak(`${totalTime} seconds, starting now`);

    let lastSecondAnnounced = totalTime;

    timerInterval = setInterval(() => {
        const now = Date.now();
        const msLeft = endTime - now;
        
        if (msLeft <= 0) {
            clearInterval(timerInterval);
            updateDisplay(0);
            speak("Time's up");
            playBeep();
            setTimeout(playBeep, 200);
            setTimeout(playBeep, 400);
            setTimeout(resetTimer, 3000);
            return;
        }

        const exactSecondsLeft = msLeft / 1000;
        const currentSecond = Math.ceil(exactSecondsLeft);
        
        updateDisplay(exactSecondsLeft);

        // Check for announcements exactly once per second boundary
        if (currentSecond !== lastSecondAnnounced && currentSecond < lastSecondAnnounced) {
            lastSecondAnnounced = currentSecond;
            
            // Last 10 seconds: voice countdown
            if (currentSecond <= 10 && currentSecond > 0) {
                speak(currentSecond);
            } 
            // Multiples of 10s (but > 10s): voice
            else if (currentSecond % 10 === 0) {
                speak(currentSecond);
            }
            // Intermediate 5s intervals (but not ending in 0): beep
            else if (currentSecond % 5 === 0 && currentSecond % 10 !== 0) {
                playBeep();
            }
        }
    }, 50); // High frequency update for smooth circle animation
}

function resetTimer() {
    clearInterval(timerInterval);
    setupControls.classList.remove('hidden');
    runningControls.classList.add('hidden');
    circle.style.stroke = '#3498db';
    updateDisplay(totalTime);
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
    }
}

startBtn.addEventListener('click', startTimer);
stopBtn.addEventListener('click', resetTimer);

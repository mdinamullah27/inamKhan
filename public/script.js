// The hero's ribbon settles into a static drawing after its entrance.
function drawHeroRibbon(canvas) {
    const context = canvas.getContext('2d');
    if (!context) return;

    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    const duration = 2800;
    const start = performance.now();
    let frame;

    function paint(now) {
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (!width || !height) return;

        const scale = Math.min(window.devicePixelRatio || 1, 2);
        const pixelsWide = Math.round(width * scale);
        const pixelsHigh = Math.round(height * scale);
        if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
            canvas.width = pixelsWide;
            canvas.height = pixelsHigh;
        }
        context.setTransform(scale, 0, 0, scale, 0, 0);
        context.clearRect(0, 0, width, height);
        const progress = motion.matches ? Math.min(1, Math.max(0, (now - start) / duration)) : 1;
        const drift = (1 - progress) ** 2;
        const ink = context.createLinearGradient(width * .16, height * .8, width, 0);
        ink.addColorStop(0, 'rgba(150, 114, 245, 0)');
        ink.addColorStop(.35, 'rgba(152, 122, 246, .32)');
        ink.addColorStop(.68, 'rgba(243, 144, 183, .64)');
        ink.addColorStop(1, 'rgba(255, 201, 132, .86)');
        context.strokeStyle = ink;
        context.lineWidth = .95;
        for (let strand = 0; strand <= 56; strand++) {
            const t = strand / 56;
            context.beginPath();
            context.moveTo(width * .1, height * (.96 - t * .14));
            context.bezierCurveTo(
                width * .41, height * (.17 + t * .86 + drift * .2),
                width * .53, height * (1.15 - t * .27),
                width * .73, height * (.54 - t * .25 - drift * .12)
            );
            context.bezierCurveTo(
                width * .86, height * (.04 + t * .68),
                width * .99, height * (.6 - t * .91 + drift * .18),
                width * 1.08, height * (.13 - t * .22)
            );
            context.stroke();
        }
        if (progress < 1) frame = requestAnimationFrame(paint);
    }

    function refresh() {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(paint);
    }
    new ResizeObserver(refresh).observe(canvas);
    motion.addEventListener('change', refresh);
    refresh();
}

const ribbon = document.querySelector('.hero-ribbons');
if (ribbon && 'ResizeObserver' in window) drawHeroRibbon(ribbon);

if ('IntersectionObserver' in window) {
    const entrances = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                entry.target.classList.add('entered-view');
                entrances.unobserve(entry.target);
            }
        }
    }, { threshold: .08 });
    document.querySelectorAll('.section-title, .project-card, .pub-item, .timeline-item')
        .forEach(element => entrances.observe(element));
}

/* ================================
   Mobile Menu Toggle
=============================== */
const menuToggle = document.getElementById('menuToggle');
const navLinks = document.getElementById('navLinks');

if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        menuToggle.classList.toggle('active', isOpen);
        menuToggle.setAttribute('aria-expanded', isOpen);
    });

    const closeMenu = () => {
        navLinks.classList.remove('open');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
    };

    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && navLinks.classList.contains('open')) {
            closeMenu();
            menuToggle.focus();
        }
    });
    window.matchMedia('(min-width: 769px)').addEventListener('change', event => {
        if (event.matches) closeMenu();
    });
}

/* ================================
   Back to Top Button
=============================== */
const backToTopButton = document.getElementById('backToTop');

if (backToTopButton) {
    window.addEventListener('scroll', () => {
        backToTopButton.classList.toggle('visible', window.scrollY > 400);
    });

    backToTopButton.addEventListener('click', () => {
        window.scrollTo({ top: 0 });
    });
}

/* ================================
   Contact Form → FormSubmit (emails inamkhan.me@gmail.com directly)
=============================== */
const FORMSUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/880dbd43a85920e08e3230d1568f9e91';
const CHAT_API_URL = 'https://portfolio-xdk9.vercel.app/chat';
const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
const contactSubmit = document.getElementById('contactSubmit');

const setFormStatus = (text, type) => {
    if (!formStatus) return;
    formStatus.textContent = text;
    formStatus.classList.remove('success', 'error');
    if (type) formStatus.classList.add(type);
};

if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = contactForm.name.value.trim();
        const email = contactForm.email.value.trim();
        const subject = contactForm.subject.value.trim();
        const message = contactForm.message.value.trim();

        if (!name || !email || !subject || !message) {
            setFormStatus('Please fill in all fields before sending.', 'error');
            return;
        }

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailPattern.test(email)) {
            setFormStatus('Please enter a valid email address.', 'error');
            return;
        }

        const originalBtnHtml = contactSubmit.innerHTML;
        contactSubmit.disabled = true;
        contactSubmit.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        setFormStatus('Sending your message...', null);

        try {
            const res = await fetch(FORMSUBMIT_ENDPOINT, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    name,
                    email,
                    subject,
                    message,
                    _subject: `Portfolio: ${subject}`,
                    _captcha: 'false',
                    _template: 'table',
                    _url: 'https://mdinamullah27.github.io/inamKhan',
                }),
            });

            const data = await res.json().catch(() => ({}));

            if (res.ok && (data.success === 'true' || data.success === true)) {
                contactForm.reset();
                setFormStatus('✅ Message sent! Inam will reply to you soon.', 'success');
            } else {
                throw new Error(data.message || 'Submission rejected');
            }
        } catch (error) {
            console.error('Contact form error:', error);
            setFormStatus('⚠️ Could not send. Please email inamkhan.me@gmail.com directly.', 'error');
        } finally {
            contactSubmit.disabled = false;
            contactSubmit.innerHTML = originalBtnHtml;
        }
    });
}

/* ================================
   Chatbot
=============================== */
const chatBubble = document.getElementById('chat-bubble');
const chatPopup = document.getElementById('chat-popup');
const closeChat = document.getElementById('close-chat');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatMessages = document.getElementById('chat-messages');

let chatHistory = [];

const toggleChat = () => {
    chatPopup.classList.toggle('chat-hidden');
    if (!chatPopup.classList.contains('chat-hidden')) {
        chatInput.focus();
    }
};

if (chatBubble && chatPopup && closeChat) {
    chatBubble.addEventListener('click', toggleChat);
    closeChat.addEventListener('click', toggleChat);
}

const escapeHtml = (str) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const addMessage = (sender, message) => {
    let messageHtml;

    if (sender === 'user') {
        messageHtml = `<p>${escapeHtml(message).replace(/\n/g, '<br>')}</p>`;
    } else {
        messageHtml = marked.parse(message);
    }

    const avatarIcon = sender === 'user' ? 'fa-user' : 'fa-robot';
    const rowClass = sender === 'user' ? 'user-row' : 'bot-row';
    const msgClass = sender === 'user' ? 'user-msg' : 'bot-msg';
    const avatarClass = sender === 'user' ? 'user-avatar' : 'bot-avatar';

    const html = `
        <div class="msg-row ${rowClass}">
            <div class="msg-avatar ${avatarClass}"><i class="fas ${avatarIcon}"></i></div>
            <div class="msg ${msgClass}">${messageHtml}</div>
        </div>
    `;

    chatMessages.insertAdjacentHTML('beforeend', html);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

const showTypingIndicator = () => {
    const html = `
        <div id="typing-indicator" class="msg-row bot-row">
            <div class="msg-avatar bot-avatar"><i class="fas fa-robot"></i></div>
            <div class="msg bot-msg">
                <div class="typing-dots">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
            </div>
        </div>
    `;
    chatMessages.insertAdjacentHTML('beforeend', html);
    chatMessages.scrollTop = chatMessages.scrollHeight;
};

const removeTypingIndicator = () => {
    document.getElementById('typing-indicator')?.remove();
};

const handleChatSubmit = async (e) => {
    e.preventDefault();
    const userMessage = chatInput.value.trim();
    if (!userMessage) return;

    addMessage('user', userMessage);
    chatInput.value = '';

    chatHistory.push({ role: 'user', content: userMessage });

    showTypingIndicator();

    try {
        const response = await fetch(CHAT_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMessage, history: chatHistory.slice(0, -1) }),
        });

        if (!response.ok) throw new Error('Network response was not ok.');

        const data = await response.json();
        removeTypingIndicator();
        addMessage('bot', data.response);
        chatHistory.push({ role: 'assistant', content: data.response });
    } catch (error) {
        console.error('Error with chat API:', error);
        removeTypingIndicator();
        addMessage('bot', 'Sorry, I seem to be having trouble connecting. Please try again later.');
    }
};

if (chatForm) {
    chatForm.addEventListener('submit', handleChatSubmit);
}

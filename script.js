// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Navbar background on scroll
window.addEventListener('scroll', function() {
    const navbar = document.querySelector('.navbar');
    if (window.scrollY > 50) {
        navbar.style.background = 'rgba(10, 10, 10, 0.98)';
    } else {
        navbar.style.background = 'rgba(10, 10, 10, 0.95)';
    }
});

// Animate elements on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver(function(entries) {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe all cards and sections
document.querySelectorAll('.testimonial-card, .pricing-card').forEach(card => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(30px)';
    card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(card);
});

// Close navbar on mobile when clicking a link
document.querySelectorAll('.navbar-nav .nav-link').forEach(link => {
    link.addEventListener('click', () => {
        const navbarToggler = document.querySelector('.navbar-toggler');
        const navbarCollapse = document.querySelector('.navbar-collapse');
        if (navbarCollapse.classList.contains('show')) {
            navbarToggler.click();
        }
    });
});

// Add rock-style cursor effect
document.addEventListener('mousemove', function(e) {
    // Create spark effect on mouse move (optional enhancement)
    if (Math.random() > 0.98) {
        const spark = document.createElement('div');
        spark.style.position = 'fixed';
        spark.style.left = e.clientX + 'px';
        spark.style.top = e.clientY + 'px';
        spark.style.width = '3px';
        spark.style.height = '3px';
        spark.style.background = 'var(--accent-orange)';
        spark.style.borderRadius = '50%';
        spark.style.pointerEvents = 'none';
        spark.style.zIndex = '9999';
        spark.style.animation = 'sparkle 0.6s ease-out forwards';
        document.body.appendChild(spark);
        
        setTimeout(() => {
            document.body.removeChild(spark);
        }, 600);
    }
});

// Add sparkle animation
const style = document.createElement('style');
style.textContent = `
    @keyframes sparkle {
        0% {
            opacity: 1;
            transform: scale(1);
        }
        100% {
            opacity: 0;
            transform: scale(0) translateY(-20px);
        }
    }
`;
document.head.appendChild(style);

// Add scroll progress indicator
function createScrollProgress() {
    const progressBar = document.createElement('div');
    progressBar.style.position = 'fixed';
    progressBar.style.top = '0';
    progressBar.style.left = '0';
    progressBar.style.width = '0%';
    progressBar.style.height = '3px';
    progressBar.style.background = 'linear-gradient(90deg, var(--accent-orange), var(--light-orange))';
    progressBar.style.zIndex = '10000';
    progressBar.style.transition = 'width 0.1s ease';
    document.body.appendChild(progressBar);

    window.addEventListener('scroll', () => {
        const scrollPercent = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
        progressBar.style.width = scrollPercent + '%';
    });
}

// Initialize scroll progress on page load
document.addEventListener('DOMContentLoaded', createScrollProgress);

// Add typing effect for hero title (optional enhancement)
function addTypingEffect() {
    const heroTitle = document.querySelector('.hero h1');
    if (heroTitle) {
        const originalText = heroTitle.textContent;
        heroTitle.textContent = '';
        heroTitle.style.borderRight = '3px solid var(--accent-orange)';
        
        let i = 0;
        const typeWriter = () => {
            if (i < originalText.length) {
                heroTitle.textContent += originalText.charAt(i);
                i++;
                setTimeout(typeWriter, 100);
            } else {
                setTimeout(() => {
                    heroTitle.style.borderRight = 'none';
                }, 1000);
            }
        };
        
        setTimeout(typeWriter, 500);
    }
}

// Initialize typing effect on page load
document.addEventListener('DOMContentLoaded', addTypingEffect);

/* =========================================================================
   Configurateur de prestation
   Source de données UNIQUE — aucun prix n'est dupliqué ailleurs.
   Pour ajouter une option future (saxophoniste, écran LED, captation…),
   il suffit d'ajouter un objet au tableau `options` : la logique de calcul
   du prix et l'affichage s'adaptent automatiquement.
   ========================================================================= */
const CONFIGURATOR_DATA = {
    formules: [
        {
            id: 'musiciens',
            name: 'Musiciens uniquement',
            price: 1000,
            desc: 'Le groupe joue, vous gérez le son. Idéal si vous avez déjà un ingénieur du son et le matériel sur place.',
            features: ['Ambiance de folie', "Jusqu'à 2h30 de prestation"]
        },
        {
            id: 'son',
            name: 'Musiciens + Son',
            price: 1700,
            desc: 'La formule clef en main pour une qualité sonore professionnelle.',
            features: ['Ingénieur du son', 'Matériel son pro', "Jusqu'à 2h30 de prestation"]
        },
        {
            id: 'son-lumieres',
            name: 'Musiciens + Son + Lumières',
            price: 2300,
            desc: "L'expérience concert, pour un show digne d'un festival.",
            features: ['Ingénieur du son', 'Ingénieur lumière', 'Matériel son & lumière pro', "Jusqu'à 2h30 de prestation"]
        }
    ],
    formations: [
        {
            id: 'double',
            name: 'Double voix',
            supplement: 250,
            featured: true,
            badge: '✨ Le spectacle le plus complet',
            desc: "Deux chanteurs pour encore plus d'énergie sur scène : harmonies vocales, duos emblématiques et un répertoire encore plus riche (5 musiciens)."
        },
        {
            id: 'simple',
            name: 'Simple voix',
            supplement: 0,
            desc: 'Formation standard — 4 musiciens : chant/guitare, guitare, basse, batterie.'
        }
    ],
    // Options additives génériques. `type` définit le comportement :
    //   'quantity' → interrupteur + stepper (prix = unitPrice × quantité)
    //   'toggle'   → interrupteur simple (prix fixe)
    options: [
        {
            id: 'dj',
            type: 'quantity',
            name: 'Ajouter un DJ',
            hint: 'Prolongez la soirée après le concert',
            unitPrice: 200,
            unit: 'heure',
            unitPlural: 'heures',
            min: 1,
            max: 4,
            defaultQty: 2,
            detailLabel: 'Durée souhaitée'
        }
    ]
};

(function initConfigurator() {
    const root = document.getElementById('configurator');
    if (!root) return;

    const data = CONFIGURATOR_DATA;

    // État — aucun choix n'est présélectionné : le client compose lui-même.
    const state = {
        formule: null,
        formation: null,
        options: {}
    };
    data.options.forEach(opt => {
        state.options[opt.id] = { active: false, qty: opt.defaultQty || opt.min || 1 };
    });

    const euro = n => n.toLocaleString('fr-FR') + ' €';
    const find = (arr, id) => arr.find(x => x.id === id);

    /* ---- Rendu des cartes Formule ---- */
    function renderFormules() {
        const container = document.getElementById('config-formules');
        container.innerHTML = '';
        data.formules.forEach(f => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'config-card';
            btn.setAttribute('aria-pressed', 'false');
            btn.innerHTML = `
                <span class="config-card-check"><i class="fas fa-check"></i></span>
                <div class="config-card-name">${f.name}</div>
                <div class="config-card-price">${euro(f.price)}</div>
                <p class="config-card-desc">${f.desc}</p>
                <ul class="config-card-features">${f.features.map(x => `<li>${x}</li>`).join('')}</ul>`;
            btn.addEventListener('click', () => { state.formule = f.id; update(); });
            container.appendChild(btn);
        });
    }

    /* ---- Rendu des cartes Formation ---- */
    function renderFormations() {
        const container = document.getElementById('config-formations');
        container.innerHTML = '';
        data.formations.forEach(f => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'config-card' + (f.featured ? ' config-card--featured' : '');
            btn.setAttribute('aria-pressed', 'false');
            const priceLabel = f.supplement > 0
                ? `<span class="from">Supplément</span> +${euro(f.supplement)}`
                : 'Inclus';
            btn.innerHTML = `
                <span class="config-card-check"><i class="fas fa-check"></i></span>
                ${f.badge ? `<span class="config-card-badge">${f.badge}</span>` : ''}
                <div class="config-card-name">${f.name}</div>
                <div class="config-card-price">${priceLabel}</div>
                <p class="config-card-desc">${f.desc}</p>`;
            btn.addEventListener('click', () => { state.formation = f.id; update(); });
            container.appendChild(btn);
        });
    }

    /* ---- Rendu des options ---- */
    function renderOptions() {
        const container = document.getElementById('config-options');
        container.innerHTML = '';
        data.options.forEach(opt => {
            const wrap = document.createElement('div');
            wrap.className = 'config-option';
            wrap.dataset.optId = opt.id;

            const priceLabel = opt.type === 'quantity'
                ? `${euro(opt.unitPrice)} / ${opt.unit}`
                : `+${euro(opt.price)}`;

            let detail = '';
            if (opt.type === 'quantity') {
                detail = `
                    <div class="config-option-detail">
                        <div class="config-option-detail-inner">
                            <span class="config-option-detail-label">${opt.detailLabel}</span>
                            <div class="config-stepper" data-stepper="${opt.id}">
                                <button type="button" data-step="-1" aria-label="Diminuer">−</button>
                                <span class="config-stepper-value" data-qty="${opt.id}"></span>
                                <button type="button" data-step="1" aria-label="Augmenter">+</button>
                            </div>
                        </div>
                    </div>`;
            }

            wrap.innerHTML = `
                <label class="config-option-toggle">
                    <input type="checkbox" data-toggle="${opt.id}">
                    <span class="config-switch"></span>
                    <span class="config-option-label">
                        <span class="config-option-name">${opt.name}</span>
                        <span class="config-option-hint">${opt.hint || ''}</span>
                    </span>
                    <span class="config-option-price">${priceLabel}</span>
                </label>
                ${detail}`;

            // Interrupteur
            wrap.querySelector(`[data-toggle="${opt.id}"]`).addEventListener('change', e => {
                state.options[opt.id].active = e.target.checked;
                update();
            });

            // Stepper +/-
            wrap.querySelectorAll('[data-step]').forEach(b => {
                b.addEventListener('click', () => {
                    const st = state.options[opt.id];
                    const next = st.qty + parseInt(b.dataset.step, 10);
                    st.qty = Math.min(opt.max, Math.max(opt.min, next));
                    update();
                });
            });

            container.appendChild(wrap);
        });
    }

    /* ---- Prix d'une option ---- */
    function optionPrice(opt) {
        const st = state.options[opt.id];
        if (!st.active) return 0;
        return opt.type === 'quantity' ? opt.unitPrice * st.qty : opt.price;
    }

    /* ---- Recalcul complet + affichage ---- */
    let lastTotal = null;
    function update() {
        const formule = find(data.formules, state.formule);
        const formation = find(data.formations, state.formation);

        // Cartes Formule
        document.querySelectorAll('#config-formules .config-card').forEach((card, i) => {
            const on = data.formules[i].id === state.formule;
            card.classList.toggle('is-selected', on);
            card.setAttribute('aria-pressed', on);
        });
        // Cartes Formation
        document.querySelectorAll('#config-formations .config-card').forEach((card, i) => {
            const on = data.formations[i].id === state.formation;
            card.classList.toggle('is-selected', on);
            card.setAttribute('aria-pressed', on);
        });
        // Options
        data.options.forEach(opt => {
            const st = state.options[opt.id];
            const wrap = document.querySelector(`.config-option[data-opt-id="${opt.id}"]`);
            wrap.classList.toggle('is-active', st.active);
            const cb = wrap.querySelector(`[data-toggle="${opt.id}"]`);
            if (cb) cb.checked = st.active;
            if (opt.type === 'quantity') {
                const qtyEl = wrap.querySelector(`[data-qty="${opt.id}"]`);
                if (qtyEl) qtyEl.textContent = st.qty + ' ' + (st.qty > 1 ? opt.unitPlural : opt.unit);
                const btns = wrap.querySelectorAll('[data-step]');
                btns.forEach(b => {
                    const dir = parseInt(b.dataset.step, 10);
                    b.disabled = (dir < 0 && st.qty <= opt.min) || (dir > 0 && st.qty >= opt.max);
                });
            }
        });

        const summary = root.querySelector('.config-summary');
        const recap = document.getElementById('config-recap');
        const totalEl = document.getElementById('config-total');
        const cta = document.getElementById('config-cta');

        // Tant que la formule ET la formation ne sont pas choisies, on invite
        // le client à composer sa prestation avant de dévoiler le tarif.
        const complete = formule && formation;
        if (!complete) {
            summary.classList.add('is-incomplete');
            recap.innerHTML = '';
            totalEl.textContent = 'Faites votre choix pour découvrir le tarif';
            cta.classList.add('is-disabled');
            cta.setAttribute('aria-disabled', 'true');
            cta.removeAttribute('href');
            lastTotal = null;
            return;
        }

        summary.classList.remove('is-incomplete');
        cta.classList.remove('is-disabled');
        cta.removeAttribute('aria-disabled');

        // Récapitulatif
        const rows = [];
        let total = formule.price;
        rows.push({ label: formule.name, value: euro(formule.price) });
        if (formation.supplement > 0) {
            total += formation.supplement;
            rows.push({ label: 'Option ' + formation.name, value: '+' + euro(formation.supplement), supp: true });
        }
        data.options.forEach(opt => {
            const p = optionPrice(opt);
            if (p > 0) {
                const st = state.options[opt.id];
                const detail = opt.type === 'quantity' ? ` (${st.qty} ${st.qty > 1 ? opt.unitPlural : opt.unit})` : '';
                total += p;
                rows.push({ label: opt.name.replace(/^Ajouter (un |une )?/i, '') + detail, value: '+' + euro(p), supp: true });
            }
        });

        recap.innerHTML = rows.map(r => `
            <div class="config-recap-row${r.supp ? ' is-supp' : ''}">
                <span class="config-recap-label">${r.label}</span>
                <span class="config-recap-leader"></span>
                <span class="config-recap-value">${r.value}</span>
            </div>`).join('');

        totalEl.textContent = euro(total);
        if (lastTotal !== null && total !== lastTotal) {
            totalEl.classList.remove('pulse');
            void totalEl.offsetWidth; // relance l'animation
            totalEl.classList.add('pulse');
        }
        lastTotal = total;
    }

    /* ---- Sélection courante, exposée au formulaire de devis ----
       Renvoie à la fois :
         - `payload` : les identifiants bruts envoyés au backend (qui
           revalide et recalcule le prix de son côté) ;
         - `summary` : un récapitulatif lisible affiché dans la modale, pour
           que le client voie exactement la prestation qu'il demande. */
    function getSelection() {
        const formule = find(data.formules, state.formule);
        const formation = find(data.formations, state.formation);
        if (!formule || !formation) {
            return { complete: false, summary: [], total: 0, payload: null };
        }

        const summary = [{ label: formule.name, value: euro(formule.price) }];
        if (formation.supplement > 0) {
            summary.push({ label: formation.name, value: '+' + euro(formation.supplement) });
        } else {
            summary.push({ label: formation.name, value: 'Inclus' });
        }

        let total = formule.price + formation.supplement;
        const options = {};
        data.options.forEach(opt => {
            const st = state.options[opt.id];
            options[opt.id] = { active: st.active, qty: st.qty };
            if (st.active) {
                const p = optionPrice(opt);
                total += p;
                const qtyLabel = opt.type === 'quantity'
                    ? st.qty + ' ' + (st.qty > 1 ? opt.unitPlural : opt.unit)
                    : 'Oui';
                summary.push({
                    label: opt.name.replace(/^Ajouter (un |une )?/i, ''),
                    value: qtyLabel + ' (+' + euro(p) + ')'
                });
            }
        });

        return {
            complete: true,
            summary,
            total,
            totalLabel: euro(total),
            payload: {
                formule: formule.id,
                formation: formation.id,
                options
            }
        };
    }

    // Initialisation
    renderFormules();
    renderFormations();
    renderOptions();
    update();

    // API publique minimale pour le formulaire de devis (voir quote-form.js).
    window.MaracuyaConfigurator = { getSelection };
})();
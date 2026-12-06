"""Génère les effets sonores (audio/sfx) et la musique originale (audio/music) par synthèse.

Aucune ressource externe : tout est synthétisé (numpy/scipy), donc libre de droits.
La musique suit la ligne de temps du film (timeline/timeline.json) : intensité par scène,
montée finale et résolution.
Usage : python3 scripts/generate_audio.py [--only sfx|music]
"""
import json, os, sys, argparse
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100
rs = np.random.RandomState(7)
SFX = os.path.join(ROOT, 'audio', 'sfx')
MUS = os.path.join(ROOT, 'audio', 'music')
os.makedirs(SFX, exist_ok=True); os.makedirs(MUS, exist_ok=True)

# ---------------------------------------------------------------- utilitaires
def t_(d): return np.arange(int(d * SR)) / SR
def noise(d, seed=None):
    r = np.random.RandomState(seed) if seed is not None else rs
    return r.randn(int(d * SR))
def brown(d, seed=None):
    x = np.cumsum(noise(d, seed)); x = signal.lfilter([1], [1, -0.995], noise(d, seed)); return x / (np.abs(x).max() + 1e-9)
def bp(x, lo, hi, order=2): return signal.sosfilt(signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos'), x)
def lp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'lowpass', fs=SR, output='sos'), x)
def hp(x, f, order=2): return signal.sosfilt(signal.butter(order, f, 'highpass', fs=SR, output='sos'), x)
def env(n, a, d, s_lvl=0.0, r=0.0, total=None):
    """Enveloppe ADSR en secondes (s_lvl maintenu jusqu'à total-r)."""
    total = total or (a + d + r)
    N = int(total * SR); e = np.zeros(N)
    A, D, R = int(a * SR), int(d * SR), int(r * SR)
    e[:A] = np.linspace(0, 1, A) if A else 1
    e[A:A + D] = np.linspace(1, s_lvl, len(e[A:A + D]))
    e[A + D:N - R] = s_lvl
    if R: e[N - R:] = np.linspace(e[N - R - 1] if N - R - 1 >= 0 else s_lvl, 0, R)
    return e[:n] if n else e
def expdec(d, tau): return np.exp(-t_(d) / tau)
def norm(x, peak=0.89):
    m = np.abs(x).max()
    return x * (peak / m) if m > 0 else x
def stereo(x, width=0.0, pan=0.0):
    if x.ndim == 2: return x
    d = int(0.011 * SR * width)
    l = x.copy(); r = np.concatenate([np.zeros(d), x[:len(x) - d]]) if d else x.copy()
    gl, gr = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    return np.stack([l * gl * 1.414, r * gr * 1.414], 1)
_ir_cache = {}
def reverb(x, size=2.0, mix=0.3, bright=6000, seed=3):
    x = stereo(x)
    key = (size, bright, seed)
    if key not in _ir_cache:
        n = int(size * SR); tt = np.arange(n) / SR
        irs = []
        for c in range(2):
            r = np.random.RandomState(seed + c).randn(n) * np.exp(-tt * 6.9 / size)
            r = lp(r, bright); r[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR)); irs.append(r / np.sqrt((r ** 2).sum()))
        _ir_cache[key] = irs
    irs = _ir_cache[key]
    wet = np.stack([signal.fftconvolve(x[:, c], irs[c])[: len(x)] for c in range(2)], 1)
    return x * (1 - mix) + wet * mix * 2.2
def pad_tail(x, sec): return np.concatenate([x, np.zeros((int(sec * SR),) + x.shape[1:])])
def save(name, x, peak=0.89):
    x = stereo(x); x = norm(x, peak)
    f = int(0.004 * SR); x[:f] *= np.linspace(0, 1, f)[:, None]; x[-f:] *= np.linspace(1, 0, f)[:, None]
    sf.write(os.path.join(SFX, name + '.wav'), x.astype(np.float32), SR, subtype='PCM_16')
    print('  sfx', name, f'{len(x) / SR:.2f}s')
def sine(f, d, phase=0):
    if np.isscalar(f): return np.sin(2 * np.pi * f * t_(d) + phase)
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)
def bell(f, d, decay=0.6, partials=((1, 1), (2.76, 0.35), (5.4, 0.12), (8.9, 0.05))):
    x = sum(a * sine(f * m, d) * expdec(d, decay / (1 + m * 0.4)) for m, a in partials)
    return x * env(len(x), 0.002, 0.01, 1, 0.0, d)
def loopify(x, xf=0.6):
    """Rend un son bouclable par fondu enchaîné fin/début."""
    n = int(xf * SR); a = x[:n]; b = x[-n:]; w = np.linspace(0, 1, n)
    if x.ndim == 2: w = w[:, None]
    out = x[:-n].copy(); out[:n] = a * w + b * (1 - w); return out

# ---------------------------------------------------------------- effets
def make_sfx():
    print('Effets sonores :')
    # Souffles de transition
    for name, d, lo, hi, sub in [('whoosh', 1.3, 250, 4200, 0), ('whoosh_deep', 1.9, 120, 2400, 1)]:
        n = noise(d, 11); tt = t_(d); out = np.zeros_like(n)
        centers = lo * (hi / lo) ** np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5
        blocks = 64
        for i in range(0, len(n), len(n) // blocks):
            c = centers[min(i, len(n) - 1)]
            seg = bp(n[max(0, i - 2048): i + len(n) // blocks], c * 0.6, min(c * 1.6, SR / 2 - 100))
            out[i: i + len(n) // blocks] = seg[-len(out[i: i + len(n) // blocks]):]
        e = np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 2.2
        x = out * e
        if sub: x = x / np.abs(x).max() + 0.5 * sine(np.linspace(90, 38, len(tt)), d) * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 3
        L = x * np.linspace(1.2, 0.5, len(x)); R = x * np.linspace(0.5, 1.2, len(x))
        save(name, reverb(np.stack([L, R], 1), 1.6, 0.25))
    # Impact du titre
    d = 4.0; tt = t_(d)
    boom = sine(np.linspace(70, 34, len(tt)) , d) * expdec(d, 0.9) + 0.5 * lp(noise(d, 2), 400) * expdec(d, 0.18)
    save('impact', reverb(boom, 3.0, 0.35, 3000))
    # Tap interface
    d = 0.09; x = hp(noise(d, 3), 2500) * expdec(d, 0.004) * 0.6 + sine(1900, d) * expdec(d, 0.012) * 0.5 + sine(900, d) * expdec(d, 0.02) * 0.3
    save('ui_tap', reverb(pad_tail(x, 0.25), 0.6, 0.15), 0.6)
    d = 0.35; x = bp(noise(d, 4), 900, 6000) * np.sin(np.pi * t_(d) / d) ** 2
    save('ui_swipe', reverb(x, 0.6, 0.15), 0.4)
    # Notification (deux notes cristallines)
    d = 1.6; x = np.zeros(int(d * SR))
    for k, (f, at) in enumerate([(1318.5, 0.0), (1975.5, 0.11)]):
        b = bell(f, d - at, 0.5); x[int(at * SR): int(at * SR) + len(b)] += b * (0.9 if k else 1)
    save('notif', reverb(x, 1.4, 0.3, 9000), 0.75)
    # Validation (arpège majeur)
    d = 2.2; x = np.zeros(int(d * SR))
    for f, at in [(1046.5, 0), (1318.5, 0.07), (1568, 0.14), (2093, 0.21)]:
        b = bell(f, d - at, 0.55, ((1, 1), (2, 0.25), (3.01, 0.1))); x[int(at * SR): int(at * SR) + len(b)] += b
    save('confirm', reverb(x, 1.8, 0.35, 9000), 0.75)
    d = 1.2; save('ding', reverb(bell(1760, d, 0.4, ((1, 1), (2.4, 0.2))), 1.2, 0.3), 0.6)
    # Envoi d'impulsion (balayage montant + scintillement)
    d = 1.4; tt = t_(d)
    sweep = sine(300 * (5 ** (tt / d)), d) * np.sin(np.pi * np.clip(tt / d, 0, 1)) ** 1.5 * 0.6
    spark = hp(noise(d, 5), 6000) * (tt / d) ** 2 * expdec(d, 0.9) * 0.4
    save('pulse_send', reverb(sweep + spark + 0.3 * bell(2637, d, 0.3) * (tt > 0.9), 2.0, 0.4, 10000), 0.7)
    # Blips de données
    d = 3.0; x = np.zeros(int(d * SR)); r = np.random.RandomState(9)
    tt = 0.0
    while tt < d - 0.1:
        f = r.choice([880, 1175, 1318, 1568, 1760, 2349]); L = r.uniform(0.02, 0.05)
        b = sine(f, L) * env(int(L * SR), 0.002, L - 0.004, 0, 0.002, L) * r.uniform(0.3, 0.8)
        x[int(tt * SR): int(tt * SR) + len(b)] += b
        tt += r.uniform(0.04, 0.16) * (1 + tt / d)
    save('data_blips', reverb(x, 1.0, 0.25), 0.5)
    # Ronronnement de serveurs (boucle)
    d = 10.0; tt = t_(d)
    hum = 0.35 * sine(60, d) + 0.18 * sine(120, d) + 0.06 * sine(180, d)
    fan = lp(noise(d, 6), 900) * 0.9 + bp(noise(d, 7), 2500, 5000) * 0.08
    fan *= 1 + 0.08 * np.sin(2 * np.pi * 0.7 * tt)
    save('server_hum', loopify(stereo(hum + fan, 0.5)), 0.5)
    # Scintillement de grille hexagonale (montée)
    d = 4.0; tt = t_(d); x = np.zeros(len(tt)); r = np.random.RandomState(12)
    for k in range(40):
        at = r.uniform(0, d - 0.6); f = r.choice([1318.5, 1568, 1760, 1975.5, 2349, 2637, 3136])
        b = bell(f, 0.8, 0.25, ((1, 1), (3, 0.08))) * (at / d) * 0.6
        s0 = int(at * SR); x[s0: s0 + len(b)] += b[: len(x) - s0]
    x += bp(noise(d, 13), 3000, 9000) * (tt / d) ** 2 * 0.25
    save('hex_shimmer', reverb(x, 2.5, 0.45, 11000), 0.6)
    d = 0.4; save('hex_tick', reverb(bell(3520, d, 0.08, ((1, 1),)), 0.6, 0.3), 0.4)
    # Balayage radar
    d = 2.2; tt = t_(d)
    ping = sine(1046.5, d) * expdec(d, 0.35) * 0.6
    sweep = bp(noise(d, 14), 400, 3500) * np.sin(np.pi * np.clip(tt / 1.6, 0, 1)) ** 2 * 0.25
    save('scan', reverb(ping + sweep, 2.0, 0.45), 0.6)
    # Montée de tension (analyse algorithmique)
    d = 4.0; tt = t_(d)
    x = sum(sine(f * (1 + 0.5 * (tt / d) ** 2), d) * 0.2 for f in [220, 330, 440.5])
    x = x * (tt / d) ** 2 + bp(noise(d, 15), 1500, 7000) * (tt / d) ** 3 * 0.3
    save('riser', reverb(x, 2.0, 0.35), 0.55)
    # Moteur (boucle) : grave, discret
    d = 8.0; tt = t_(d)
    f0 = 36 + 1.5 * np.sin(2 * np.pi * 0.23 * tt)
    eng = sum((1 / k) * sine(f0 * k, d) for k in range(1, 9)) * (1 + 0.15 * np.sin(2 * np.pi * f0 * 0.5 * tt))
    eng = lp(eng, 420) + 0.25 * lp(noise(d, 16), 300) + 0.08 * bp(noise(d, 17), 600, 1800)
    save('engine_loop', loopify(stereo(eng, 0.3)), 0.6)
    for name, a, b in [('car_arrive', 1.0, 0.0), ('car_depart', 0.2, 1.0)]:
        d = 3.0; tt = t_(d); k = tt / d
        lvl = a + (b - a) * k
        f0 = 30 + 22 * lvl
        eng = sum((1 / m) * sine(f0 * m, d) for m in range(1, 9))
        x = lp(eng, 500) * (0.4 + 0.6 * lvl) + 0.3 * lp(noise(d, 18), 500) * (0.3 + 0.7 * lvl)
        x *= np.sin(np.pi * np.clip(k, 0, 1)) ** 0.7 if name == 'car_depart' else np.clip(1.15 - k, 0, 1)
        save(name, reverb(x, 1.0, 0.15), 0.6)
    # Ambiance de circulation (boucle)
    d = 24.0; tt = t_(d); r = np.random.RandomState(21)
    amb = lp(noise(d, 22), 250) * 0.6 + bp(noise(d, 23), 300, 1200) * 0.12
    for k in range(9):
        at = r.uniform(0, d - 4); L = r.uniform(2.5, 4.0); n = int(L * SR); s0 = int(at * SR)
        car = bp(noise(L, 30 + k), 200, 1800) * np.sin(np.pi * np.linspace(0, 1, n)) ** 3 * r.uniform(0.3, 0.7)
        pan = np.linspace(-1, 1, n) * r.choice([-1, 1])
        amb_st = np.zeros((n, 2)); amb_st[:, 0] = car * (1 - pan) / 2; amb_st[:, 1] = car * (1 + pan) / 2
        if k == 0: base = stereo(amb, 0.8)
        base[s0: s0 + n] += amb_st[: len(base) - s0]
    save('traffic_amb', loopify(reverb(base, 1.5, 0.2)), 0.55)
    # Grésillement de cuisson
    d = 8.0; tt = t_(d); r = np.random.RandomState(31)
    x = hp(noise(d, 32), 2500) * (0.5 + 0.5 * np.abs(lp(noise(d, 33), 6))) * 0.35
    for k in range(900):
        at = r.uniform(0, d - 0.01); s0 = int(at * SR); L = int(r.uniform(0.001, 0.004) * SR)
        x[s0: s0 + L] += r.randn(L) * r.uniform(0.3, 1.0)
    save('sizzle', loopify(stereo(hp(x, 1500), 0.6)), 0.5)
    # Sac en papier
    d = 1.4; x = np.zeros(int(d * SR)); r = np.random.RandomState(41)
    for k in range(70):
        at = r.uniform(0, 1.0); L = int(r.uniform(0.005, 0.03) * SR); s0 = int(at * SR)
        x[s0: s0 + L] += bp(r.randn(L), 1200, 7000) * r.uniform(0.2, 1)
    save('bag_rustle', reverb(x, 0.7, 0.15), 0.55)
    # Clochette de porte
    d = 2.0; x = bell(2349, d, 0.5) + 0.7 * np.concatenate([np.zeros(int(0.09 * SR)), bell(2793, d - 0.09, 0.45)])
    save('door_bell', reverb(x, 1.2, 0.25), 0.55)
    # Portière
    d = 0.9; tt = t_(d)
    x = lp(noise(d, 51), 300) * expdec(d, 0.05) + 0.8 * sine(85, d) * expdec(d, 0.08) + 0.3 * hp(noise(d, 52), 3000) * expdec(d, 0.006)
    save('car_door', reverb(x, 0.8, 0.12), 0.7)
    # Pas
    d = 3.4; x = np.zeros(int(d * SR))
    for k in range(6):
        s0 = int((0.15 + k * 0.5) * SR); L = 0.18
        st = lp(noise(L, 60 + k), 900) * expdec(L, 0.03) + 0.2 * hp(noise(L, 70 + k), 2500) * expdec(L, 0.008)
        x[s0: s0 + len(st)] += st * (0.8 + 0.2 * (k % 2))
    save('footsteps', reverb(x, 0.8, 0.15), 0.5)
    # Imprimante de tickets
    d = 1.6; tt = t_(d)
    x = np.sign(np.sin(2 * np.pi * 52 * tt)) * 0.3 * (np.sin(2 * np.pi * 7 * tt) > -0.2)
    x = bp(x + 0.4 * noise(d, 80), 800, 5000) * env(len(tt), 0.02, 0.1, 1, 0.1, d)
    save('printer', reverb(x, 0.6, 0.12), 0.5)
    # Montée finale
    d = 3.5; tt = t_(d)
    x = bp(noise(d, 90), 2000, 12000) * (tt / d) ** 3 + 0.3 * sine(110 * (1 + tt / d), d) * (tt / d) ** 2
    save('swell', reverb(x, 2.0, 0.3), 0.6)
    make_restaurant_amb()

def make_restaurant_amb():
    """Murmure de salle : phrases françaises synthétisées par plusieurs voix, filtrées et réverbérées."""
    d = 24.0; base = np.zeros((int(d * SR), 2)); r = np.random.RandomState(101)
    try:
        import sherpa_onnx as so
        M = os.path.join(ROOT, 'models', 'supertonic3') + '/'
        tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(
            duration_predictor=M + 'duration_predictor.onnx', text_encoder=M + 'text_encoder.onnx', vector_estimator=M + 'vector_estimator.onnx',
            vocoder=M + 'vocoder.onnx', tts_json=M + 'tts.json', unicode_indexer=M + 'unicode_indexer.bin', voice_style=M + 'voice.bin'), num_threads=4)))
        phrases = ["Tu as goûté le dessert ? Il est vraiment excellent.", "Oui, on revient la semaine prochaine avec les enfants.",
                   "Deux burgers et une salade pour la table six.", "C'est prêt, je l'envoie tout de suite.", "Franchement, la soirée était parfaite.",
                   "Tu veux encore un peu d'eau ?", "On partage une grande assiette de frites ?", "Le service est rapide ce soir.",
                   "J'ai réservé pour huit heures.", "Il fait beau, on aurait pu manger dehors.", "Une commande à emporter, au nom de Martin.",
                   "Ça sent vraiment bon ici."]
        for k in range(26):
            g = so.GenerationConfig(); g.sid = int(r.randint(0, 10)); g.speed = 1.05; g.num_steps = 4; g.extra = {'lang': 'fr'}
            y = np.asarray(tts.generate(phrases[k % len(phrases)], g).samples, dtype=np.float64)
            at = int(r.uniform(-1, d - 1) * SR); pan = r.uniform(-0.8, 0.8); gain = r.uniform(0.25, 0.6)
            for c, gc in enumerate([(1 - pan) / 2, (1 + pan) / 2]):
                for s0 in (at, at + len(base)):  # bouclage
                    a0 = max(0, s0); a1 = min(len(base), s0 + len(y))
                    if a1 > a0: base[a0:a1, c] += y[a0 - s0: a1 - s0] * gc * gain
    except Exception as e:  # pragma: no cover
        print('  (murmure TTS indisponible, bruit filtré utilisé)', e)
        base += stereo(bp(noise(d, 102), 200, 1500) * 0.3, 0.6)
    base = np.stack([lp(base[:, c], 1800) for c in range(2)], 1)
    # tintements de vaisselle
    for k in range(18):
        at = r.uniform(0, d - 1); f = r.choice([2600, 3100, 3500, 4200, 5100])
        b = bell(f, 0.6, 0.08, ((1, 1), (2.3, 0.4))) * r.uniform(0.05, 0.15)
        s0 = int(at * SR); pan = r.uniform(-1, 1)
        base[s0: s0 + len(b), 0] += b * (1 - pan) / 2; base[s0: s0 + len(b), 1] += b * (1 + pan) / 2
    base += stereo(lp(noise(d, 103), 500) * 0.05, 0.8)
    save('restaurant_amb', loopify(reverb(base, 1.6, 0.45, 5000)), 0.5)

# ---------------------------------------------------------------- musique
NOTE = lambda n: 440.0 * 2 ** ((n - 69) / 12)
# progression en ré mineur : Dm9 – B♭maj7 – Fmaj7 – C6/9  (i – VI – III – VII)
CHORDS = [[50, 57, 60, 64, 65], [46, 53, 57, 62, 65], [53, 57, 60, 64, 67], [48, 55, 59, 62, 64]]
BASS = [38, 34, 41, 36]
ARP = [[62, 65, 69, 72, 74, 72, 69, 65], [62, 65, 69, 70, 74, 70, 69, 65], [60, 64, 65, 69, 72, 69, 65, 64], [60, 62, 64, 67, 71, 67, 64, 62]]
BPM = 96.0; BEAT = 60 / BPM; BAR = 4 * BEAT

def additive(f, d, bright=6, detune=(0, -7, 7), gains=None):
    tt = t_(d); out = np.zeros(len(tt))
    for c in detune:
        ff = f * 2 ** (c / 1200); ph = rs.uniform(0, 6.28)
        for k in range(1, 14):
            if ff * k > 9000: break
            out += np.sin(2 * np.pi * ff * k * tt + ph * k) * (1 / k) * np.exp(-k / bright)
    return out / len(detune)

def make_music(tl):
    total = tl['total'] / tl['fps'] + 6.0
    N = int(total * SR)
    scenes = {s['id']: (s['start'] / tl['fps'], (s['start'] + s['duration']) / tl['fps']) for s in tl['scenes']}
    # intensité de chaque couche dans le temps (0..1), par scène
    lv = {  # pad, basse, arpège, pulsation, charleston, cloches
        's01': (0.9, 0.5, 0.0, 0.0, 0.0, 0.5), 's02': (0.8, 0.7, 0.8, 0.3, 0.3, 0.2), 's03': (0.9, 0.8, 0.7, 0.6, 0.3, 0.6),
        's04': (0.8, 0.9, 0.9, 0.8, 0.6, 0.3), 's05': (0.7, 0.7, 0.6, 0.5, 0.3, 0.3), 's06': (0.7, 0.6, 0.35, 0.2, 0.0, 0.5),
        's07': (0.75, 0.85, 0.8, 0.8, 0.6, 0.2), 's08': (0.7, 0.7, 0.5, 0.4, 0.2, 0.3), 's09': (0.8, 0.9, 0.9, 0.85, 0.65, 0.3),
        's10': (1.0, 0.9, 0.6, 0.4, 0.2, 0.8),
    }
    tt_ctrl = np.arange(0, total, 0.05)
    curves = np.zeros((6, len(tt_ctrl)))
    for i, t in enumerate(tt_ctrl):
        cur = 's01'
        for sid, (a, b) in scenes.items():
            if t >= a: cur = sid
        curves[:, i] = lv[cur]
    # adoucit les changements
    k = np.hanning(60); k /= k.sum()
    curves = np.stack([np.convolve(np.pad(c, 30, mode='edge'), k, mode='same')[30:-30] for c in curves])
    end_s10 = scenes['s10'][1]
    fade_out = np.clip((end_s10 + 2.5 - tt_ctrl) / 6.0, 0, 1)
    intro_in = np.clip(tt_ctrl / 3.0, 0, 1)
    curves *= (fade_out * intro_in)[None, :]
    # final : la rythmique s'efface pendant les dernières secondes
    final = np.clip((tt_ctrl - (end_s10 - 7.5)) / 2.0, 0, 1)
    curves[2:5] *= (1 - final)[None, :]
    C = lambda i: np.interp(np.arange(N) / SR, tt_ctrl, curves[i])

    pad = np.zeros(N); bass = np.zeros(N); arp = np.zeros(N); pulse = np.zeros(N); hats = np.zeros(N); bells = np.zeros(N)
    n_bars = int(total / BAR) + 2
    for b in range(0, n_bars, 2):  # un accord toutes les 2 mesures
        ci = (b // 2) % 4; start = b * BAR; d = 2 * BAR + 2.0
        s0 = int(start * SR)
        if s0 >= N: break
        e = env(int(d * SR), 1.6, 0.5, 0.85, 2.2, d)
        for n_ in CHORDS[ci]:
            v = additive(NOTE(n_), d, bright=3.5) * e * 0.16
            pad[s0: s0 + len(v)] += v[: N - s0]
        bv = (np.sin(2 * np.pi * NOTE(BASS[ci]) * t_(d)) + 0.25 * np.sin(4 * np.pi * NOTE(BASS[ci]) * t_(d))) * env(int(d * SR), 0.08, 0.6, 0.7, 1.5, d) * 0.5
        bass[s0: s0 + len(bv)] += bv[: N - s0]
        # arpège en croches
        for step in range(16):
            at = start + step * BEAT / 2; s1 = int(at * SR)
            if s1 >= N: break
            f = NOTE(ARP[ci][step % 8] + (12 if step >= 8 and step % 3 == 0 else 0)); L = 0.9
            tt = t_(L)
            pl = sum((1 / k) * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (4 + k * 2.2)) for k in range(1, 8)) * 0.22
            arp[s1: s1 + len(pl)] += pl[: N - s1]
        # pulsation (temps 1 et 3) et charleston (contretemps)
        for beat in range(8):
            at = start + beat * BEAT; s1 = int(at * SR)
            if s1 >= N: break
            if beat % 2 == 0:
                L = 0.5; tt = t_(L); kk = np.sin(2 * np.pi * np.cumsum(48 + 70 * np.exp(-tt * 28)) / SR) * np.exp(-tt * 7) * 0.8
                pulse[s1: s1 + len(kk)] += kk[: N - s1]
            s2 = int((at + BEAT / 2) * SR)
            if s2 < N:
                L = 0.08; h = hp(noise(L, beat + b), 7000) * expdec(L, 0.018) * 0.25
                hats[s2: s2 + len(h)] += h[: N - s2]
        # cloches aléatoires (texture)
        r = np.random.RandomState(b)
        for _ in range(3):
            at = start + r.uniform(0, 2 * BAR); s1 = int(at * SR)
            if s1 >= N: continue
            f = NOTE(r.choice(CHORDS[ci]) + 24)
            bl = bell(f, 2.5, 0.9, ((1, 1), (2.0, 0.15), (3.0, 0.05))) * 0.12
            bells[s1: s1 + len(bl)] += bl[: N - s1]
    # filtre du pad qui respire lentement
    pad = lp(pad, 2400)
    arp_st = stereo(arp, 0.4)
    # écho ping-pong (croche pointée)
    dly = int(0.75 * BEAT * SR); fb = 0.38
    echo = np.zeros_like(arp_st)
    for k in range(1, 6):
        sh = dly * k; g = fb ** k
        if sh >= N: break
        ch = k % 2
        echo[sh:, ch] += arp[: N - sh] * g
    arp_st = arp_st + lp(echo.T, 3500).T * 0.8
    mix = (stereo(pad * C(0), 0.9) * 1.0 + stereo(lp(bass, 220) * C(1), 0) * 0.32 + arp_st * C(2)[:, None] * 0.8
           + stereo(hp(pulse, 45) * C(3), 0) * 0.2 + stereo(hats * C(4), 0.6) * 0.5 + stereo(bells * C(5), 0.9) * 0.9)
    mix = reverb(mix, 3.2, 0.32, 7000, seed=77)
    # accord final tenu (résolution sur ré majeur add9) avec une nappe lumineuse
    fin_at = end_s10 - 6.5; d = 9.0; s0 = int(fin_at * SR)
    fin = np.zeros(int(d * SR))
    for n_ in [50, 57, 62, 66, 69, 76]:
        fin += additive(NOTE(n_), d, bright=4) * 0.12
    fin *= env(len(fin), 1.2, 1.0, 0.8, 5.5, d)
    fin_st = reverb(stereo(lp(fin, 3000), 0.9), 4.0, 0.45, 8000, seed=78)
    mix[s0: s0 + len(fin_st)] += fin_st[: N - s0] * 1.1
    # compression douce + normalisation
    mix = np.tanh(mix * 1.2) / 1.2
    mix = norm(mix, 0.8)
    sf.write(os.path.join(MUS, 'theme.wav'), mix.astype(np.float32), SR, subtype='PCM_16')
    print(f'  musique theme.wav {len(mix) / SR:.1f}s')

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--only', default=None); a = ap.parse_args()
    if a.only in (None, 'sfx'): make_sfx()
    if a.only in (None, 'music'):
        print('Musique :')
        make_music(json.load(open(os.path.join(ROOT, 'timeline', 'timeline.json'))))

"""Voix off avec ElevenLabs (alternative à generate_voice.py, qui utilise Supertonic en local).

Économie de crédits :
  - plafond (--budget) vérifié AVANT chaque appel : le script s'arrête au lieu de le dépasser ;
  - cache par phrase (audio/voice_elevenlabs/cache) : une phrase déjà générée n'est jamais redemandée ;
  - une seule prise par phrase ; Whisper signale les phrases douteuses, à refaire seulement avec --redo.
La clé API est injectée par le proxy réseau de l'environnement (aucune clé dans le code).

Sorties : audio/voice_elevenlabs/sXX.wav + voice_manifest.json (même format que audio/voice/).
--install copie ces fichiers dans audio/voice/ (l'ancienne voix est sauvegardée dans audio/voice_supertonic/).
Usage : python3 scripts/generate_voice_elevenlabs.py --only s01 [--budget 400] [--redo s01.1] [--install]
"""
import argparse, difflib, hashlib, io, json, os, re, shutil, sys, unicodedata, urllib.request, urllib.error
import numpy as np, soundfile as sf, librosa
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'audio', 'voice_elevenlabs')
CACHE = os.path.join(OUT, 'cache')
SR = 44100
PAUSE = 0.6
VOICE = {'name': 'George', 'id': 'JBFqnCBsd6RMkjVDRZzb'}
MODEL = 'eleven_multilingual_v2'
SETTINGS = {'stability': 0.55, 'similarity_boost': 0.75, 'style': 0.1, 'use_speaker_boost': True, 'speed': 1.0}
API = 'https://api.elevenlabs.io/v1'
HDR = {'xi-api-key': 'sk_proxy-injected'}  # remplacée par le proxy

ap = argparse.ArgumentParser()
ap.add_argument('--only', action='append', help='scène(s) à générer, ex. s01 (répétable)')
ap.add_argument('--budget', type=int, default=400, help='crédits maximum pour cette exécution')
ap.add_argument('--redo', action='append', default=[], help='phrase à régénérer, ex. s01.1')
ap.add_argument('--install', action='store_true')
args = ap.parse_args()

def api(path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None,
                                 headers={**HDR, 'Content-Type': 'application/json'})
    return urllib.request.urlopen(req, timeout=120).read()

def used():
    d = json.loads(api('/user/subscription'))
    return d['character_count'], d['character_limit']

if args.install:
    bak = os.path.join(ROOT, 'audio', 'voice_supertonic')
    if not os.path.exists(bak):
        shutil.copytree(os.path.join(ROOT, 'audio', 'voice'), bak)
        print('ancienne voix sauvegardée dans', bak)
    for f in os.listdir(OUT):
        if f.endswith('.wav') or f == 'voice_manifest.json':
            shutil.copy(os.path.join(OUT, f), os.path.join(ROOT, 'audio', 'voice', f))
    print('voix ElevenLabs installée dans audio/voice/'); sys.exit()

nar = json.load(open(os.path.join(ROOT, 'scripts', 'narration.json')))
scenes = [s for s in nar['scenes'] if not args.only or s['id'] in args.only]
os.makedirs(CACHE, exist_ok=True)

def key(text):
    return hashlib.sha1(json.dumps([VOICE['id'], MODEL, SETTINGS, text]).encode()).hexdigest()[:16]

# estimation et contrôle du budget avant tout appel
todo = []
for sc in scenes:
    for i, text in enumerate(sc['sentences']):
        t = sc.get('tts_elevenlabs', {}).get(str(i), text)
        p = os.path.join(CACHE, key(t) + '.mp3')
        if not os.path.exists(p) or f"{sc['id']}.{i}" in args.redo:
            todo.append(len(t))
cost = sum(todo)
u0, lim = used()
print(f'phrases à générer : {len(todo)}, coût estimé {cost} crédits ; budget {args.budget} ; compte {u0}/{lim} utilisés')
if cost > args.budget:
    sys.exit('ARRÊT : le coût estimé dépasse le budget. Augmentez --budget en connaissance de cause.')
if u0 + cost > lim:
    sys.exit('ARRÊT : crédits du compte insuffisants.')

asr = WhisperModel(os.path.join(ROOT, 'models', 'whisper-small'), device='cpu', compute_type='int8', cpu_threads=4)

def norm(t):
    t = unicodedata.normalize('NFKD', t.lower().replace('’', "'").replace('500', 'cinq cents'))
    return re.sub(r"[^a-z0-9' ]+", ' ', ''.join(c for c in t if not unicodedata.combining(c))).split()

def trim(y, thr_db=-45):
    env = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    db = 20 * np.log10(env + 1e-9)
    idx = np.where(db > db.max() + thr_db)[0]
    a = max(0, idx[0] * 256 - 1500); b = min(len(y), (idx[-1] + 1) * 256 + 3000)
    y = y[a:b].copy(); f = int(0.01 * SR)
    y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y

mpath = os.path.join(OUT, 'voice_manifest.json')
manifest = json.load(open(mpath)) if os.path.exists(mpath) else {'engine': f"ElevenLabs {MODEL} — voix {VOICE['name']}", 'sampleRate': SR, 'scenes': {}}
doubtful = []
for sc in scenes:
    parts, sents, t = [], [], 0.0
    texts = [sc.get('tts_elevenlabs', {}).get(str(i), x) for i, x in enumerate(sc['sentences'])]
    for i, text in enumerate(sc['sentences']):
        tt = texts[i]
        p = os.path.join(CACHE, key(tt) + '.mp3')
        if not os.path.exists(p) or f"{sc['id']}.{i}" in args.redo:
            body = {'text': tt, 'model_id': MODEL, 'language_code': 'fr', 'voice_settings': SETTINGS,
                    'previous_text': texts[i - 1] if i else None, 'next_text': texts[i + 1] if i + 1 < len(texts) else None}
            body = {k: v for k, v in body.items() if v is not None}
            data = api(f"/text-to-speech/{VOICE['id']}?output_format=mp3_44100_128", body)
            open(p, 'wb').write(data)
            print(f"  {sc['id']}.{i} généré ({len(tt)} crédits)")
        y, _ = librosa.load(p, sr=SR, mono=True)
        y = trim(y.astype(np.float32))
        segs, _ = asr.transcribe(librosa.resample(y, orig_sr=SR, target_sr=16000), language='fr', beam_size=5, word_timestamps=True)
        segs = list(segs)
        hyp = ' '.join(s.text.strip() for s in segs)
        sim = difflib.SequenceMatcher(None, norm(text), norm(hyp)).ratio()
        if sim < 0.93: doubtful.append(f"{sc['id']}.{i} (sim {sim:.2f}) « {hyp} »")
        if parts:
            parts.append(np.zeros(int(PAUSE * SR), np.float32)); t += PAUSE
        d = len(y) / SR
        sents.append(dict(text=text, start=round(t, 3), end=round(t + d, 3), sim=round(sim, 3), asr=hyp,
                          words=[dict(w=w.word.strip(), s=round(w.start + t, 3), e=round(w.end + t, 3)) for s in segs for w in s.words]))
        parts.append(y); t += d
    audio = np.concatenate(parts)
    sf.write(os.path.join(OUT, f"{sc['id']}.wav"), audio, SR, subtype='PCM_16')
    manifest['scenes'][sc['id']] = dict(duration=round(len(audio) / SR, 3), sentences=sents)
    json.dump(manifest, open(mpath, 'w'), ensure_ascii=False, indent=1)
    print(f"{sc['id']} : {len(audio) / SR:.2f} s")
u1, _ = used()
print(f'crédits consommés par cette exécution : {u1 - u0} ; total compte {u1}/{lim}')
print('phrases à réécouter :', doubtful or 'aucune')

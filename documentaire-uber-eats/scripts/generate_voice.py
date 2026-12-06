"""Génère la voix off française (Supertonic 3, local via sherpa-onnx).

Pour chaque phrase : plusieurs prises sont synthétisées, puis transcrites par Whisper
(faster-whisper, modèle small local). On garde la prise la plus fidèle au texte.
Sorties :
  audio/voice/sXX.wav            narration de chaque scène (44,1 kHz mono)
  audio/voice/voice_manifest.json  durée, début/fin des phrases et horodatage des mots
Usage : python3 scripts/generate_voice.py [--takes 4] [--speaker 8] [--only s03]
"""
import argparse, difflib, json, os, re, sys, unicodedata
import numpy as np, soundfile as sf, librosa
import sherpa_onnx as so
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
M = os.path.join(ROOT, 'models', 'supertonic3') + '/'
SR = 44100
PAUSE_BETWEEN_SENTENCES = 0.6   # secondes
ap = argparse.ArgumentParser()
ap.add_argument('--takes', type=int, default=4)
ap.add_argument('--speaker', type=int, default=None)
ap.add_argument('--only', default=None)
args = ap.parse_args()

nar = json.load(open(os.path.join(ROOT, 'scripts', 'narration.json')))
vcfg = nar['voice']
sid = args.speaker if args.speaker is not None else vcfg['speakerId']

tts = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(
    supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=M + 'duration_predictor.onnx', text_encoder=M + 'text_encoder.onnx',
        vector_estimator=M + 'vector_estimator.onnx', vocoder=M + 'vocoder.onnx',
        tts_json=M + 'tts.json', unicode_indexer=M + 'unicode_indexer.bin', voice_style=M + 'voice.bin'),
    num_threads=4)))
asr = WhisperModel(os.path.join(ROOT, 'models', 'whisper-small'), device='cpu', compute_type='int8', cpu_threads=4)

def norm(t):
    t = t.lower().replace('’', "'").replace('500', 'cinq cents')
    t = unicodedata.normalize('NFKD', t)
    t = ''.join(c for c in t if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9' ]+", ' ', t).split()

def trim(y, thr_db=-45):
    env = librosa.feature.rms(y=y, frame_length=1024, hop_length=256)[0]
    db = 20 * np.log10(env + 1e-9)
    idx = np.where(db > db.max() + thr_db)[0]
    if len(idx) == 0: return y
    a = max(0, idx[0] * 256 - 1500); b = min(len(y), (idx[-1] + 1) * 256 + 3000)
    y = y[a:b].copy()
    f = int(0.01 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    return y

def transcribe(y, words=False):
    y16 = librosa.resample(y, orig_sr=SR, target_sr=16000)
    segs, _ = asr.transcribe(y16, language='fr', beam_size=5, word_timestamps=words)
    segs = list(segs)
    text = ' '.join(s.text.strip() for s in segs)
    lp = float(np.mean([s.avg_logprob for s in segs])) if segs else -5
    ws = [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3)) for s in segs for w in (s.words or [])]
    return text, lp, ws

manifest = {'speakerId': sid, 'sampleRate': SR, 'scenes': {}}
mpath = os.path.join(ROOT, 'audio', 'voice', 'voice_manifest.json')
if args.only and os.path.exists(mpath): manifest = json.load(open(mpath))
os.makedirs(os.path.join(ROOT, 'out', 'voice_takes'), exist_ok=True)

for sc in nar['scenes']:
    if args.only and sc['id'] != args.only: continue
    parts, sents, t = [], [], 0.0
    for i, text in enumerate(sc['sentences']):
        tts_text = sc.get('tts', {}).get(str(i), text).replace('’', "'")
        best = None
        for k in range(args.takes):
            g = so.GenerationConfig(); g.sid = sid; g.speed = vcfg['speed']; g.num_steps = vcfg['numSteps']; g.extra = {'lang': 'fr'}
            y = trim(np.asarray(tts.generate(tts_text, g).samples, dtype=np.float32))
            hyp, lp, _ = transcribe(y)
            sim = difflib.SequenceMatcher(None, norm(text), norm(hyp)).ratio()
            score = sim + 0.15 * lp
            sf.write(os.path.join(ROOT, 'out', 'voice_takes', f"{sc['id']}_{i}_{k}.wav"), y, SR)
            print(f"  {sc['id']}.{i} take {k}: sim={sim:.3f} lp={lp:.3f} dur={len(y)/SR:.2f}s  «{hyp}»", flush=True)
            if best is None or score > best[0]: best = (score, y, sim, hyp)
        y = best[1]
        _, _, words = transcribe(y, words=True)
        if parts:
            parts.append(np.zeros(int(PAUSE_BETWEEN_SENTENCES * SR), np.float32)); t += PAUSE_BETWEEN_SENTENCES
        d = len(y) / SR
        sents.append(dict(text=text, start=round(t, 3), end=round(t + d, 3), sim=round(best[2], 3), asr=best[3],
                          words=[dict(w=w['w'], s=round(w['s'] + t, 3), e=round(w['e'] + t, 3)) for w in words]))
        parts.append(y); t += d
    audio = np.concatenate(parts)
    sf.write(os.path.join(ROOT, 'audio', 'voice', f"{sc['id']}.wav"), audio, SR, subtype='PCM_16')
    manifest['scenes'][sc['id']] = dict(duration=round(len(audio) / SR, 3), sentences=sents)
    print(f"{sc['id']}: {len(audio)/SR:.2f}s, min sim {min(s['sim'] for s in sents)}", flush=True)
    json.dump(manifest, open(mpath, 'w'), ensure_ascii=False, indent=1)
print('total voix', round(sum(v['duration'] for v in manifest['scenes'].values()), 2), 's')

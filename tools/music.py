# Prepares the background music: cuts the silence at both ends so that it loops well, brings it to a normal loudness,
# and saves a small copy with its title and copyright kept. Needs numpy and soundfile.
# Usage: python tools/music.py path/to/song.mp3   -> src/audio/music.mp3
import os, sys
import numpy as np, soundfile as sf

LOUD = -16.0                                                             # LUFS, about as loud as a song on a streaming service
out = 'src/audio/music.mp3'; src = sys.argv[1]
x, sr = sf.read(src, dtype='float64', always_2d=True); x = x[:, :2]
with sf.SoundFile(src) as f: tags = {'TIT2': f.title, 'TPE1': f.artist, 'TALB': f.album, 'TYER': (f.date or '')[:4], 'TCOP': f.copyright}

def weigh(x):                                                            # loudness after ITU-R BS.1770
    w = np.exp(-2j * np.pi * np.arange(len(x) // 2 + 1) / len(x)); f = np.fft.rfft(x, axis=0)
    K = np.tan(np.pi * 1681.9744509555319 / sr); Q = 0.7071752369554193; H = 10 ** (3.99984385397 / 20); B = H ** 0.499666774155; d = 1 + K / Q + K * K
    f = f * (((H + B * K / Q + K * K) + 2 * (K * K - H) * w + (H - B * K / Q + K * K) * w * w) / (d + 2 * (K * K - 1) * w + (1 - K / Q + K * K) * w * w))[:, None]
    K = np.tan(np.pi * 38.13547087613982 / sr); Q = 0.5003270373253953; d = 1 + K / Q + K * K
    f = f * ((1 - 2 * w + w * w) / (1 + 2 * (K * K - 1) / d * w + (1 - K / Q + K * K) / d * w * w))[:, None]; y = np.fft.irfft(f, len(x), axis=0)
    n, h = int(0.4 * sr), int(0.1 * sr); c = np.cumsum(np.vstack([np.zeros((1, y.shape[1])), y * y]), axis=0); a = np.arange(0, len(y) - n, h); z = ((c[a + n] - c[a]) / n).sum(axis=1)
    db = lambda v: -0.691 + 10 * np.log10(v + 1e-12); z = z[db(z) > -70]; return db(z[db(z) > db(z.mean()) - 10].mean())

on = np.where(np.abs(x).max(axis=1) > 0.001)[0]; x = x[max(0, on[0] - int(0.04 * sr)):on[-1] + int(0.12 * sr)]
n = int(0.02 * sr); ramp = np.linspace(0, 1, n)[:, None]; x[:n] *= ramp; x[-n:] *= ramp[::-1]
was = weigh(x); gain = min(10 ** ((LOUD - was) / 20), 0.955 / np.abs(x).max()); x *= gain
os.makedirs(os.path.dirname(out), exist_ok=True); sf.write(out, x, sr, format='MP3', subtype='MPEG_LAYER_III', compression_level=0.60, bitrate_mode='CONSTANT')
part = b''.join(k.encode() + (len(v) * 2 + 3).to_bytes(4, 'big') + b'\0\0\1\xff\xfe' + v.encode('utf-16-le') for k, v in tags.items() if v); m = len(part)
body = open(out, 'rb').read(); open(out, 'wb').write(b'ID3\3\0\0' + bytes([m >> 21 & 127, m >> 14 & 127, m >> 7 & 127, m & 127]) + part + body)
print(f'{out}: {len(x) / sr:.1f} s, {os.path.getsize(out) // 1024} KB, {was:.1f} -> {weigh(x):.1f} LUFS,', ', '.join(v for v in tags.values() if v).encode('ascii', 'replace').decode())

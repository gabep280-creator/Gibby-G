"""Clone takes of new script lines in Gabe's own voice (only his, only when he asks). Usage: voice_dub.py REF seeds, run in a folder holding vo/refREF.wav
(10-16 s of clean speech, 24 kHz mono, from the same day). About 40 s per line per take on this CPU."""
import sys,torch,numpy as np,soundfile as sf,time
torch.set_num_threads(2)
from chatterbox.tts import ChatterboxTTS
m=ChatterboxTTS.from_pretrained('cpu')
ref=sys.argv[1]; seeds=[int(x) for x in sys.argv[2].split(',')]
L=dict(a="People call, ask your price, and never book.",b="Next time, give them a reason to book before they hang up.",
c="Book your appointment on this call, and get a one hundred dollar Hotel Savings Card.",d="Same fee. More booked calls.",e="Creative Marketing Incentives.",
f="C M I has been trusted by eighteen thousand plus businesses for over twenty years.")
m.prepare_conditionals(f'vo/ref{ref}.wav',exaggeration=.5)
for s in seeds:
    for k,t in L.items():
        torch.manual_seed(s*100+ord(k)); t0=time.time(); w=m.generate(t,exaggeration=.5,cfg_weight=.4,temperature=.7)
        sf.write(f'vo/{k}_{ref}{s}.wav',w.squeeze().numpy(),m.sr); print(k,ref,s,round(w.shape[-1]/m.sr,2),round(time.time()-t0),flush=True)
print('FIN')

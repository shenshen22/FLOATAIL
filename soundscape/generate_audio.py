"""Original procedural audio, no external recordings. Requires numpy/scipy/ffmpeg only to regenerate; not needed to run FLOATAIL."""
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.ndimage import gaussian_filter1d
import subprocess, tempfile
root=Path(__file__).resolve().parent
sr=24000; seconds=36; N=sr*seconds; t=np.arange(N)/sr
rng=np.random.default_rng(5190)
def band(lo,hi):
    # Periodic spectral shaping ensures a continuous loop boundary.
    f=np.fft.rfftfreq(N,1/sr); z=np.fft.rfft(rng.normal(size=N))
    mask=(f/lo)**2/(1+(f/lo)**2)/(1+(f/hi)**4)
    z*=mask; z[0]=0; x=np.fft.irfft(z,n=N); return x/(np.std(x)+1e-9)
def pulse(y,at,x):
    ii=(at+np.arange(len(x)))%N; y[ii]+=x
rain=band(300,6500)*.62+band(100,2000)*.38
# Small droplets, softened rather than sharp clicks.
for _ in range(650):
    d=rng.uniform(.018,.065); q=np.arange(int(d*sr))/sr
    a=np.sin(np.pi*q/d)**2*np.sin(2*np.pi*rng.uniform(750,2300)*q)*rng.uniform(.08,.28)
    pulse(rain,rng.integers(N),a)
env=(.52+.40*np.sin(2*np.pi*t/9-.7)+.06*np.sin(2*np.pi*t/4.5))**1.25
ocean=(band(65,1400)*.65+band(180,4800)*.35)*env+band(35,160)*.12
forest=(band(95,1100)*.58+band(500,4000)*.16)*(.75+.2*np.sin(2*np.pi*t/12))
for at in [2.1,6.4,11.0,15.8,23.2,29.4,33.8]:
    for j in range(int(rng.integers(2,4))):
        d=.16+rng.uniform(0,.09); q=np.arange(int(d*sr))/sr; f=rng.uniform(1350,2200)
        phase=2*np.pi*(f*q+650*q*q+8*np.sin(2*np.pi*6*q)/(2*np.pi*6))
        pulse(forest,int((at+j*.31)*sr),np.sin(phase)*np.sin(np.pi*q/d)**2*.17)
fire=band(65,900)*.40+band(200,3300)*.12
for _ in range(120):
    d=rng.uniform(.035,.13); q=np.arange(int(d*sr))/sr; x=rng.normal(size=len(q));x=gaussian_filter1d(x,.8);x*=np.minimum(q/.007,1)*np.exp(-q/(d*.24))*rng.uniform(.2,1.2);pulse(fire,int(rng.integers(N)),x)
for key,y in [('rain',rain),('ocean',ocean),('forest',forest),('fire',fire)]:
    y=np.tanh(y*.27); y*=.77/max(.77,np.max(np.abs(y)))
    with tempfile.TemporaryDirectory() as temp:
        wav=Path(temp)/'sound.wav';write(wav,sr,np.int16(y*32767));subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-c:a','libvorbis','-q:a','5',str(root/(key+'.ogg'))],check=True)

#!/usr/bin/env python3
"""Original programmatic artwork for AIVRR (no copied assets)."""
from PIL import Image, ImageDraw, ImageFilter
import math, os, wave, struct
ROOT=os.path.join(os.path.dirname(__file__),'..','assets'); os.makedirs(ROOT,exist_ok=True)
BG=(9,10,13); CARD=(18,21,27); GOLD=(199,166,106); RED=(157,52,52); TXT=(241,241,241)
def gradient(w,h,top,bottom):
    im=Image.new('RGB',(w,h),top); d=ImageDraw.Draw(im)
    for y in range(h):
        t=y/max(h-1,1); d.line([(0,y),(w,y)],fill=tuple(int(top[i]+(bottom[i]-top[i])*t) for i in range(3)))
    return im
def rings(d,cx,cy,radii,color,width=3):
    for r in radii: d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=color,width=width)
def tower(d,cx,base,h,color):
    d.line([(cx,base),(cx,base-h)],fill=color,width=6)
    for i in range(5):
        y=base-h*i/5; wdt=90*(1-i/6)
        d.line([(cx-wdt,y),(cx+wdt,y)],fill=color,width=4)
        d.line([(cx-wdt,y),(cx,base-h*(i+1)/5)],fill=color,width=2)
        d.line([(cx+wdt,y),(cx,base-h*(i+1)/5)],fill=color,width=2)
    d.ellipse([cx-10,base-h-10,cx+10,base-h+10],fill=RED)
# Icon 1024
im=gradient(1024,1024,(13,15,20),BG); d=ImageDraw.Draw(im,'RGBA')
rings(d,512,470,[120,210,310,420],(199,166,106,90),4)
rings(d,512,470,[120],GOLD,7)
tower(d,512,860,560,GOLD)
d.line([(212,860),(812,860)],fill=(199,166,106,160),width=4)
im.save(os.path.join(ROOT,'icon.png'))
# Splash 1284x2778
im=gradient(1284,2778,(13,15,20),BG); d=ImageDraw.Draw(im,'RGBA')
rings(d,642,1150,[160,300,470,660],(199,166,106,70),5); tower(d,642,1900,900,GOLD)
im.save(os.path.join(ROOT,'splash.png'))
# Covers
def cover(name,hue_shift,seed):
    im=gradient(1200,800,(16,19,26),BG); d=ImageDraw.Draw(im,'RGBA')
    cx=300+seed*130
    rings(d,cx,330,[70,140,230,340,470],(199,166,106,80),4)
    tower(d,cx,720,470,(199,166,106,220))
    for i in range(90):
        x=(i*137+seed*61)%1200; y=(i*89+seed*37)%520
        d.ellipse([x,y,x+3,y+3],fill=(241,241,241,120))
    for i in range(9):
        x=60+i*130; hh=120+((i*53+seed*29)%180)
        d.rectangle([x,800-hh,x+86,800],fill=(18,21,27,235),outline=(29,34,44,255))
        for wy in range(800-hh+18,780,34):
            for wx in range(x+12,x+74,22):
                if (wx+wy+seed)%3: d.rectangle([wx,wy,wx+9,wy+13],fill=(199,166,106,110))
    d.rectangle([0,742,1200,800],fill=(9,10,13,190))
    im.filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(ROOT,name))
cover('cover-last-signal.png',0,1); cover('cover-archive.png',0,2); cover('cover-listener.png',0,3)
# Evidence photo: corridor doors
im=gradient(1200,800,(20,23,30),BG); d=ImageDraw.Draw(im,'RGBA')
for i in range(6):
    x=70+i*185; d.rectangle([x,150,x+130,720],fill=CARD,outline=(199,166,106,120),width=3)
    d.ellipse([x+102,440,x+118,456],fill=GOLD)
d.rectangle([440,150,570,720],fill=(29,34,44),outline=RED,width=5)
im.save(os.path.join(ROOT,'evidence-corridor.png'))
# Morse wav: SILENCE  ... .. .-.. . -. -.-. .
seq="... .. .-.. . -. -.-. ."
sr=22050; frames=[]
def tone(dur,f=880):
    n=int(sr*dur)
    for i in range(n):
        env=min(1,i/400,(n-i)/400)
        frames.append(int(12000*env*math.sin(2*math.pi*f*i/sr)))
def silence(dur): frames.extend([0]*int(sr*dur))
for ch in seq:
    if ch=='.': tone(0.12); silence(0.12)
    elif ch=='-': tone(0.36); silence(0.12)
    else: silence(0.28)
with wave.open(os.path.join(ROOT,'morse-day4.wav'),'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
    w.writeframes(b''.join(struct.pack('<h',f) for f in frames))
print(sorted(os.listdir(ROOT)))

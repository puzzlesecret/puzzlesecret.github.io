// An original short swing-style instrumental, synthesized locally. No recordings.
export function createGalleryRadio(ctx, destination) {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(destination);
    const voices = new Map();
    let on = false, next = 0, beat = 0, disposed = false, events = 0;
    const beatLength = 60 / 108;
    const chords = [[146.832, 184.997, 220, 246.942], [123.471, 146.832, 184.997, 220], [164.814, 195.998, 246.942, 293.665], [110, 138.591, 164.814, 195.998]];
    const tune = [369.994, 440, 493.883, 587.33, 554.365, 493.883, 440, 369.994, 329.628, 369.994, 440, 554.365, 493.883, 440, 369.994, 329.628];
    const real=new Float32Array(9),imag=new Float32Array([0,1,.12,.38,.08,.16,.04,.07,.02]);
    const reed=ctx.createPeriodicWave(real,imag);
    const brushBuffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.09),ctx.sampleRate);
    const brushData=brushBuffer.getChannelData(0);let seed=4827;
    for(let i=0;i<brushData.length;i++){seed=(seed*16807)%2147483647;brushData[i]=(seed/2147483647*2-1)*(1-i/brushData.length);}
    function note(hz, time, length, volume, type = 'triangle') {
        const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        if(type==='reed')o.setPeriodicWave(reed);else o.type = type;
        o.frequency.value = hz;
        if(type==='reed'){const curve=new Float32Array(24);for(let i=0;i<curve.length;i++)curve[i]=Math.sin(i/(curve.length-1)*length*5*Math.PI*2)*5;o.detune.setValueCurveAtTime(curve,time,length);}
        f.type = 'lowpass';
        f.frequency.value = type === 'sine' ? 600 : type==='reed'?2300:1500;
        f.Q.value = .5;
        g.gain.setValueAtTime(0, time);
        g.gain.linearRampToValueAtTime(volume, time + .014);
        g.gain.exponentialRampToValueAtTime(.0001, time + length);
        o.connect(f);
        f.connect(g);
        g.connect(bus);
        voices.set(o, [f, g]);
        events++;
        o.onended = () => { voices.delete(o); o.disconnect(); f.disconnect(); g.disconnect(); };
        o.start(time);
        o.stop(time + length + .03);
    }
    function brush(time){
        const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=brushBuffer;f.type='highpass';f.frequency.value=1100;g.gain.value=.022;
        s.connect(f);f.connect(g);g.connect(bus);voices.set(s,[f,g]);events++;s.onended=()=>{voices.delete(s);s.disconnect();f.disconnect();g.disconnect();};s.start(time);s.stop(time+.1);
    }
    function setOn(value) { if (disposed || on === !!value)
        return; on = !!value; if (on) {
        next = ctx.currentTime + .03;
        beat = 0;
    } bus.gain.setTargetAtTime(on ? .65 : 0, ctx.currentTime, .18); }
    function update(position, yaw, depth, time = ctx.currentTime) {
        if (disposed)
            return;
        const dx = -2.75 - position.x, dz = 5.4 - position.z, d = Math.hypot(dx, dz);
        const volume = (on ? .65 : 0) * (1 - .985 * depth) / (1 + (d / 3.4) ** 2);
        bus.gain.setTargetAtTime(volume, time, .2);
        if (!on)
            return;
        if (next < time - .3)
            next = time + .03;
        let budget = 0;
        while (next < time + .18 && budget++ < 2) {
            const chord = chords[Math.floor(beat / 4) % 4], t = next;
            note(chord[beat % 2 ? 2 : 0] / 2, t, .38, .085, 'sine');
            brush(t+(beat%2?.02:0));
            if (beat % 2 === 1)
                for (const f of chord)
                    note(f, t + .04, .17, .018);
            const n = tune[beat % tune.length];
            note(n, t, .22, .043,'reed');
            note(tune[(beat + 3) % tune.length], t + beatLength * .64, .14, .025,'reed');
            beat++;
            next += beatLength;
        }
    }
    function dispose() { disposed = true; on = false; for (const [v, chain] of voices) {
        v.onended = null;
        try {
            v.stop();
        }
        catch { }
        v.disconnect();
        chain.forEach(n => n.disconnect());
    } voices.clear(); bus.disconnect(); }
    return { setOn, update, dispose, inspect: () => ({ on, voices: voices.size, events, disposed }) };
}

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <string>
#include <vector>

namespace {
constexpr int rate = 48000;
constexpr int length = 180 * rate;
constexpr double tau = 6.283185307179586;
struct Stereo {
    float l = 0, r = 0;
    Stereo& operator+=(Stereo v) {
        l += v.l;
        r += v.r;
        return *this;
    }
};
using Track = std::vector<Stereo>;
uint32_t state = 114811;
double uniform() {
    state ^= state << 13;
    state ^= state >> 17;
    state ^= state << 5;
    return state / 4294967296.0;
}
double noise() { return uniform() * 2. - 1.; }
double ease(double t) {
    t = std::clamp(t, 0., 1.);
    return t * t * (3. - 2. * t);
}
double note(double midi) { return 440. * std::exp2((midi - 69.) / 12.); }
struct Pole {
    double value = 0;
    double filter(double x, double amount) { return value += (x - value) * amount; }
};
void place(Track& out, int frame, double x, double pan) {
    auto& v = out[(frame + length) % length];
    pan = std::clamp(pan, -1., 1.);
    v.l += x * std::sqrt(.5 - .5 * pan);
    v.r += x * std::sqrt(.5 + .5 * pan);
}

void ocean(Track& out) {
    std::array<Pole, 3> low, high, bottom, roll;
    for (int i = 0; i < length; i++) {
        double t = double(i) / rate;
        for (int k = 0; k < 3; k++) {
            double u = noise();
            double wave = .68 + .23 * std::sin(.52 * t + k * 1.3) + .08 * std::sin(1.21 * t - k);
            double mid = low[k].filter(u, .033) - bottom[k].filter(u, .004);
            double surf = high[k].filter(u, .088 + .056 * wave) - low[k].value;
            double swell = roll[k].filter(u, .016);
            double tone = .19 * mid + .046 * surf * wave + .19 * swell;
            place(out, i, tone * wave * (k == 0 ? .98 : .72), k == 0 ? 0 : k == 1 ? -.83 : .83);
        }
    }
    for (int i = 0; i < 125; i++) {
        int frame = uniform() * length;
        double pitch = 255. + std::pow(uniform(), 2) * 1660.;
        double pan = noise() * .87;
        double gain = .002 + .011 * uniform();
        for (int j = 0; j < rate * .28; j++) {
            double u = double(j) / rate;
            double ring = std::sin(tau * pitch * (u + .085 * u * u));
            place(out, frame + j, ring * gain * std::exp(-u * 27.) * ease(u * 500.), pan);
        }
    }
}

void call(Track& out, double start, double dur, double low, double high, double tail, double pan,
          double gain) {
    double phase = 0;
    Pole breath, air, flutter;
    for (int i = 0; i < int(dur * rate); i++) {
        double t = double(i) / rate, q = t / dur;
        double freq = low + (high - low) * ease(q * 2.8) + (tail - high) * ease((q - .38) * 1.69);
        const double shoulder = std::exp(-std::pow((q - .58) * 8., 2));
        const double drift = .022 * std::sin(4.91 * t + .46 * std::sin(1.7 * t));
        double tremor = .0061 * std::sin(28 * t) + drift + .008 * std::sin(11 * t) +
                        shoulder * .051 * std::sin(t * 7.72);
        tremor += flutter.filter(noise(), .0021) * .19;
        phase += tau * freq * (1. + tremor) / rate;
        double env = ease(q * 5.) * ease((1. - q) * 2.89) * (.82 + .18 * std::sin(q * 8.5));
        double tone = .67 * std::sin(phase) + .28 * std::sin(2 * phase + .63 * std::sin(2 * t));
        tone += .146 * std::sin(phase * 3.0) * ease(1. - q) + .071 * std::sin(4 * phase + .51);
        const double sigh = air.filter(noise(), .22) - breath.filter(noise(), .035);
        tone += .08 * sigh * (.62 + 1.35 * shoulder);
        tone += .15 * shoulder * std::sin(phase * .4991 + 3. * std::sin(2.6 * t));
        tone += .039 * std::sin(phase * 5.013 + .36 * std::sin(4.12 * t)) * ease(1. - q);
        tone *= .89 + .11 * std::sin(18.7 * t + .64 * std::sin(3.2 * t));
        double x = tone * env * gain;
        for (int j = 0; j < 5; j++) {
            place(out, int((start + j * .464) * rate) + i, x * (j == 0 ? 1. : .31 * std::exp(-.69 * j)),
                  pan * (j % 2 ? -1 : 1) + .23 * q);
        }
    }
}
void clicks(Track& out, double start, double pan) {
    for (int k = 0; k < 27; k++) {
        double frequency = 1200. + uniform() * 1800.;
        double strength = .067 * (.6 + .4 * uniform()) * ease((27. - k) / 7.);
        for (int m = 0; m < 3; m++) {
            for (int i = 0; i < rate * .023; i++) {
                double t = double(i) / rate;
                double x = (.64 * std::sin(tau * t * frequency) + .46 * noise()) * std::exp(-t * 710.) *
                           ease(t * 6100.);
                place(out, int((start + m * .0043) * rate) + i, x * strength / (1 + m), pan - .013 * k);
            }
        }
        start += .37 - .32 * ease(k / 20.) + .008 * noise();
    }
}
void cetaceans(Track& out) {
    call(out, 3.6, 5.6, 118, 203, 85, -.57, .084);
    call(out, 9.1, 3.4, 212, 264, 176, -.21, .034);
    call(out, 17.3, 6.85, 94, 72, 143, .63, .061);
    clicks(out, 23.4, .7);
    call(out, 31.1, 5.94, 101, 158, 91, -.31, .066);
    call(out, 39.3, 7.2, 68, 54, 47, .38, .059);
    clicks(out, 47.3, .22);
    call(out, 57.5, 6.7, 165, 116, 71, .53, .049);
    call(out, 69.7, 8.14, 94, 67, 87, -.64, .046);
    clicks(out, 78.2, .48);
    call(out, 88.3, 7.13, 51, 82, 62, .48, .051);
    call(out, 101.4, 6.7, 104, 124, 71, -.32, .046);
    call(out, 123.7, 9.2, 85, 109, 62, .41, .037);
    call(out, 151.7, 6.7, 123, 146, 81, -.24, .028);
    call(out, 169.4, 8.7, 92, 115, 63, .37, .039);
    call(out, 112.1, 5.4, 86, 73, 59, .21, .042);
}

void bow(Track& out, double start, double duration, double pitch, double gain, double pan) {
    const double hz = note(pitch);
    double a = tau * uniform(), b = tau * uniform();
    const double drift = uniform() * tau;
    for (int i = 0; i < int(duration * rate); i++) {
        const double t = double(i) / rate, u = t / duration;
        const double env = ease(u * 3.6) * ease((1. - u) * 2.7);
        const double wobble = .0013 * std::sin(.92 * t + drift) + .0005 * std::sin(4.3 * t);
        a += tau * hz * (1. + wobble) / rate;
        b += tau * hz * (1.0029 - .31 * wobble) / rate;
        double breath = .78 + .19 * std::sin(1.14 * t + drift);
        double y = .56 * std::sin(a) + .34 * std::sin(b) + .14 * std::sin(2 * a + .31);
        y += .067 * std::sin(a * 3 + .32 * std::sin(.72 * t)) * breath + .038 * std::sin(b * 4);
        place(out, int(start * rate) + i, y * gain * env * breath, pan + .13 * std::sin(.75 * t));
    }
}

void glass(Track& out, double start, double pitch, double strength, double pan) {
    const double hz = note(pitch);
    const double modes[] = {1., 2.001, 2.99, 4.04, 5.43};
    for (int m = 0; m < 5; m++) {
        double gain = strength * std::pow(.33, m);
        for (int i = 0; i < int(rate * 7. / (1. + m * .41)); i++) {
            double t = double(i) / rate;
            double env = ease(t * (7. + m * 3.)) * std::exp(-t * (.72 + .47 * m));
            place(out, int(start * rate) + i, gain * env * std::sin(tau * t * hz * modes[m]), pan);
        }
    }
}

void music(Track& out) {
    constexpr int sequence[10][5] = {{38, 45, 53, 60, 64}, {34, 41, 53, 57, 62}, {29, 41, 48, 55, 57},
                                     {36, 43, 52, 55, 62}, {31, 43, 50, 57, 58}, {34, 41, 48, 53, 57},
                                     {38, 45, 52, 53, 60}, {33, 40, 48, 55, 62}, {34, 41, 50, 57, 60},
                                     {36, 43, 50, 53, 57}};
    constexpr int motif[10][3] = {{69, 76, 72}, {65, 69, 74}, {72, 69, 67}, {64, 67, 62}, {62, 65, 69},
                                  {65, 72, 69}, {64, 65, 60}, {57, 64, 67}, {62, 65, 72}, {67, 69, 62}};
    for (int j = 0; j < 10; j++) {
        double origin = j * 18. - 4.9;
        for (int k = 0; k < 5; k++) {
            double level = k == 0 ? .087 : k == 1 ? .048 : .028;
            bow(out, origin + .39 * k, 23.7 + uniform() * 3., sequence[j][k], level,
                k == 0 ? 0 : noise() * .68);
        }
        for (int m = 0; m < 3; m++) {
            double t = origin + 8.7 + m * 3.78 + noise() * .37;
            if (m != 1 || j % 3)
                glass(out, t, motif[j][m], .028 - .004 * m, noise() * .57);
            if (m == 0)
                glass(out, t + 1.28, motif[j][m] - 12, .013, noise() * .63);
        }
    }
}

// Decorrelated feedback delays make the sound field continuous across the loop point.
void space(Track& dry, double wet) {
    constexpr int sizes[8] = {2729, 3463, 4253, 5041, 5839, 6203, 7043, 8269};
    std::array<std::vector<double>, 8> buffer;
    std::array<Pole, 8> damp;
    for (int k = 0; k < 8; k++)
        buffer[k].resize(sizes[k]);
    Pole hiL, hiR;
    for (int i = -rate * 9; i < length; i++) {
        const Stereo sample = dry[(i + length) % length];
        double total = 0, lr[2] = {}, a[8];
        for (int k = 0; k < 8; k++) {
            a[k] = damp[k].filter(buffer[k][(i + rate * 9) % sizes[k]], .32);
            total += a[k];
            lr[k % 2] += a[k] * (k % 3 == 0 ? -1. : 1.);
        }
        for (int k = 0; k < 8; k++) {
            const double input = (k % 2 ? sample.l : sample.r) * (k % 3 == 0 ? -.52 : .52);
            buffer[k][(i + rate * 9) % sizes[k]] = input + .82 * (a[k] - .25 * total);
        }
        double l = sample.l + wet * lr[0], r = sample.r + wet * lr[1];
        const float left = l - hiL.filter(l, .0041), right = r - hiR.filter(r, .0041);
        if (i >= 0)
            dry[i] = {left, right};
    }
}
}
int main(int argc, char** argv) {
    if (argc != 2)
        return 2;
    Track track(length);
    const std::string name(argv[1]);
    if (name == "water") {
        ocean(track);
        space(track, .14);
    } else if (name == "calls") {
        cetaceans(track);
        space(track, .364);
    } else if (name == "music") {
        music(track);
        space(track, .25);
    } else
        return 2;
    return std::fwrite(track.data(), sizeof(Stereo), length, stdout) == length ? 0 : 1;
}

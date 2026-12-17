extern "C" double sin(double);
extern "C" double cos(double);
static float points[1200][4];
static double noise(unsigned x) {
    x = (x ^ 61) ^ (x >> 16);
    x *= 9;
    x ^= x >> 4;
    x *= 0x27d4eb2d;
    x ^= x >> 15;
    return x / 4294967296.;
}
static double wrap(double v) { return v - __builtin_floor(v); }
extern "C" float* current(double t, double travel) {
    for (int i = 0; i < 1200; i++) {
        double z = noise(i + 4200), phase = t * .14 + i;
        points[i][0] = wrap(noise(i) + .026 * sin(phase) + t * .004 * z);
        points[i][1] = wrap(noise(i + 1500) + (travel * .34 - t * .017) * (.2 + z) + .02 * cos(phase));
        points[i][2] = z * z;
        points[i][3] = .58 + .42 * sin(phase * 3);
    }
    return points[0];
}

static constexpr int columns = 145;
static constexpr int rows = 97;
static float floor_vertices[rows][columns][3];

static double smooth(double f) { return f * f * (3.0 - 2.0 * f); }

static double terrain_sample(double x, double z) {
    const unsigned ix = static_cast<unsigned>(x);
    const unsigned iz = static_cast<unsigned>(z);
    const double dx = smooth(x - ix);
    const double dz = smooth(z - iz);
    const unsigned key = ix + 401 * iz;
    const double a = noise(key) * (1.0 - dx) + noise(key + 1) * dx;
    const double b = noise(key + 401) * (1.0 - dx) + noise(key + 402) * dx;
    return a + dz * (b - a);
}

extern "C" float* seabed(unsigned region) {
    for (int row = 0; row < rows; ++row) {
        for (int col = 0; col < columns; ++col) {
            const double x = 30.0 * col / (columns - 1) - 15.0;
            const double z = 6.0 - 24.0 * row / (rows - 1);
            double y = 0;
            double amp = 1.6;
            double freq = 0.24;
            for (int layer = 0; layer < 5; ++layer) {
                const double v = terrain_sample((x + 16.0) * freq + region * 51, (z + 21.0) * freq);
                y += (v - .5) * amp;
                amp *= .49;
                freq *= 2.12;
            }
            float* v = floor_vertices[row][col];
            v[0] = x;
            v[1] = y * (.36 + x * x * .008) + x * x * .018;
            v[2] = z;
        }
    }
    return floor_vertices[0][0];
}

struct Vector {
    double x, y, z;
    Vector operator+(Vector b) const { return {x + b.x, y + b.y, z + b.z}; }
    Vector operator-(Vector b) const { return {x - b.x, y - b.y, z - b.z}; }
    Vector operator*(double f) const { return {x * f, y * f, z * f}; }
    double squared() const { return x * x + y * y + z * z; }
    Vector limit(double max) const {
        double norm = squared();
        return norm > max * max ? (*this) * (max / __builtin_sqrt(norm)) : *this;
    }
};

struct Fish {
    Vector position, velocity;
};

constexpr int schools = 6;
constexpr int members = 48;
static Fish fish[schools][members];
static float stream[schools * members][8];
static bool initialized = false;

static Vector guide(int group, double t) {
    double a = .175 * t + group * 2.38;
    double x = 6.8 * cos(a);
    double y = 1.04 * sin(2 * a + .72 * group) + (group % 2 ? 1.87 : -2.03);
    return {x, y, -5.8 + 3.38 * sin(a)};
}

extern "C" float* flock(double t, double dt) {
    if (!initialized) {
        for (int g = 0; g < schools; ++g) {
            Vector anchor = guide(g, t);
            for (int j = 0; j < members; ++j) {
                int id = g * members + j;
                Vector offset = {(noise(id + 22) - .5) * 5., (noise(id + 657) - .5) * 2.,
                                 (noise(id + 901) - .5) * 3.};
                fish[g][j] = {anchor + offset, {-.64, .08, .09}};
            }
        }
        initialized = true;
    }

    for (int g = 0; g < schools; ++g) {
        Vector anchor = guide(g, t);
        Vector direction = (guide(g, t + .1) - anchor) * 10.;
        Vector next[members];
        for (int j = 0; j < members; ++j) {
            const Fish& a = fish[g][j];
            Vector center = {}, align = {}, avoid = {};
            int near = 0;
            for (int k = 0; k < members; ++k) {
                if (k == j)
                    continue;
                const Fish& b = fish[g][k];
                Vector gap = b.position - a.position;
                double d = gap.squared();
                if (d > 2.5)
                    continue;
                center = center + gap;
                align = align + b.velocity;
                ++near;
                if (d < .41)
                    avoid = avoid - gap * ((.41 - d) / (.027 + d));
            }
            Vector acceleration = (anchor - a.position) * .245 + (direction - a.velocity) * .95;
            if (near)
                acceleration =
                    acceleration + center * (.13 / near) + (align * (1. / near) - a.velocity) * 1.18;
            acceleration = acceleration + avoid * 1.25;
            acceleration.y += .27 * sin(j * 1.7 + t * 1.9);
            acceleration.z += .3 * cos(j * 2.1 + t * 1.3);
            next[j] = (a.velocity + acceleration.limit(2.4) * dt).limit(2.06);
        }
        for (int j = 0; j < members; ++j) {
            Fish& a = fish[g][j];
            a.velocity = next[j];
            a.position = a.position + a.velocity * dt;
            int id = g * members + j;
            float* out = stream[id];
            out[0] = a.position.x;
            out[1] = a.position.y;
            out[2] = a.position.z;
            out[3] = .23 + noise(id + 880) * .31;
            out[4] = a.velocity.x;
            out[5] = a.velocity.y;
            out[6] = a.velocity.z;
            out[7] = noise(id + 776) * 6.28;
        }
    }
    return stream[0];
}

#![no_std]

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

const STOPS: [f64; 10] = [0., 350., 780., 1450., 2450., 3650., 5100., 6850., 8100., 10935.];
const LAST: f64 = (STOPS.len() - 1) as f64;

#[no_mangle]
pub extern "C" fn depth(x: f64) -> f64 {
    let p = x.clamp(0., LAST);
    let i = (p as usize).min(STOPS.len() - 2);
    STOPS[i] + (STOPS[i + 1] - STOPS[i]) * (p - i as f64)
}

#[no_mangle]
pub extern "C" fn zone(d: f64) -> usize {
    [200., 1000., 4000., 6000.].iter().filter(|&&v| d >= v).count()
}

#[no_mangle]
pub extern "C" fn daylight(d: f64) -> f64 {
    let x = (1. - d / 1050.).max(0.);
    x * x * x
}

#[no_mangle]
pub extern "C" fn advance(position: f64, target: f64, dt: f64) -> f64 {
    let delta = target.clamp(0., LAST) - position;
    let step = dt.clamp(0., 0.075);
    if delta.abs() < 0.0001 {
        return position + delta;
    }
    let weight = 1. - 1. / (1. + 6. * step + 18. * step * step);
    position + (delta * weight).clamp(-step * 1.6, step * 1.6)
}

#[no_mangle]
pub extern "C" fn clearance(position: f64) -> f64 {
    let remaining = LAST - position.clamp(0., LAST);
    2.27 + 3.8 * remaining + 2.5 * remaining * remaining
}

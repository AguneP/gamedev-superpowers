"""What light does near a black hole, worked out without any of the game's code.

Without spin: the exact path of light in Schwarzschild's space, integrated for every angle at which a ray can leave the
camera. With spin: the edge of the shadow from the light that circles the hole for ever (Bardeen 1973), read off where
the camera stands, which agrees with rays traced one by one to 0.01 %.

A pixel's direction can be read two ways, and games do both: as the angle a camera at rest measures there, or, with
flat=True, as the direction of the ray in the hole's flat coordinates. The paths of light are the same.
"""
import numpy as np


def sweep(angles, far, flat=False):
    """How far around the hole a ray travels before it is gone, in radians, for a camera at distance far (in
    horizon radii). angles = between the ray and the direction to the hole. Rays that fall in give nan."""
    f = 1 - 1 / far
    u = np.full(len(angles), 1 / far)
    # In the plane of the ray: u = 1 / r as a function of the angle travelled. u'' = -u + 1.5 u^2
    du = (1 if flat else np.sqrt(f)) / np.tan(angles) / far
    out, alive, step = np.full(len(angles), np.nan), np.ones(len(angles), bool), 0.002
    going = lambda u: -u + 1.5 * u * u
    for i in range(int(16 / step)):
        k1, l1 = du, going(u)
        k2, l2 = du + step / 2 * l1, going(u + step / 2 * k1)
        k3, l3 = du + step / 2 * l2, going(u + step / 2 * k2)
        k4, l4 = du + step * l3, going(u + step * k3)
        new, dnew = u + step / 6 * (k1 + 2 * k2 + 2 * k3 + k4), du + step / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
        away = alive & (new <= 0)
        out[away] = i * step + step * (u / (u - new))[away]
        alive &= (new > 0) & (new < 1)
        u, du = np.where(alive, new, u), np.where(alive, dnew, du)
        if not alive.any():
            break
    return out


def shadow_angle(far):
    """Half the opening of the shadow without spin, seen by a camera at rest."""
    return float(np.arcsin(np.sqrt(27 / 4 * (1 - 1 / far)) / far))


def bent(rays, to_hole, far, flat=False):
    """Where rays end up on the sky. rays, to_hole: unit vectors. nan where they fall in."""
    cosine = np.clip(rays @ to_hole, -1, 1)
    angle = np.arccos(cosine)
    table = np.linspace(1e-3, np.pi - 1e-3, 6000)
    around = np.interp(angle, table, sweep(table, far, flat))
    side = rays - cosine[..., None] * to_hole
    side /= np.maximum(np.linalg.norm(side, axis=-1, keepdims=True), 1e-9)
    # The ray starts at angle 0 on the line from the hole to the camera and ends at angle `around`.
    return -to_hole * np.cos(around)[..., None] + side * np.sin(around)[..., None]


def spinning_edge(spin, tilt, far, points=4000):
    """The edge of the shadow as a camera at rest sees it: tangents of the angles from the direction to the hole, x to the
    right and y up, for a hole whose near side moves to the right. tilt = angle between the axis and the line to the
    camera, far = distance in units of the mass."""
    a = spin
    low = 2 * (1 + np.cos(2 / 3 * np.arccos(-a)))
    high = 2 * (1 + np.cos(2 / 3 * np.arccos(a)))
    r = low + (high - low) * (1 - np.cos(np.linspace(0, np.pi, points))) / 2
    xi = -(r ** 3 - 3 * r ** 2 + a ** 2 * r + a ** 2) / (a * (r - 1))
    eta = r ** 3 * (4 * a ** 2 - r * (r - 3) ** 2) / (a ** 2 * (r - 1) ** 2)
    swing = eta + a ** 2 * np.cos(tilt) ** 2 - xi ** 2 / np.tan(tilt) ** 2  # momentum towards the axis, squared
    xi, eta, swing = (values[swing >= 0] for values in (xi, eta, swing))
    # The same light in the frame of a camera that is at rest at this distance: how much of it goes along each direction.
    sigma, delta, s2 = far ** 2 + a ** 2 * np.cos(tilt) ** 2, far ** 2 - 2 * far + a ** 2, np.sin(tilt) ** 2
    gtt, gtp = -(1 - 2 * far / sigma), -2 * a * far * s2 / sigma
    gpp = (far ** 2 + a ** 2 + 2 * a ** 2 * far * s2 / sigma) * s2
    out = np.sqrt((far ** 2 + a ** 2 - a * xi) ** 2 - delta * ((xi - a) ** 2 + eta)) / np.sqrt(sigma * delta)
    around = (xi + gtp / gtt) / np.sqrt(gpp - gtp ** 2 / gtt)
    x, y = -around / out, np.sqrt(swing) / np.sqrt(sigma) / out
    return np.concatenate([x, x[::-1]]), np.concatenate([y, -y[::-1]])

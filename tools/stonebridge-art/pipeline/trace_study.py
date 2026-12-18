"""Trace an approved transparent art cutout into Crownless Canvas colour layers."""

from ctypes import (CDLL, POINTER, Structure, byref, c_double, c_int, c_ulong, c_void_p)
from ctypes.util import find_library
from pathlib import Path
from format_study import write_study
import argparse
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

class Bitmap(Structure):
    _fields_ = [('w',c_int),('h',c_int),('dy',c_int),('map',POINTER(c_ulong))]
class Point(Structure):
    _fields_ = [('x',c_double),('y',c_double)]
class Curve(Structure):
    _fields_ = [('n',c_int),('tag',POINTER(c_int)),('c',POINTER(Point*3))]
class PathData(Structure):
    pass
PathData._fields_ = [('area',c_int),('sign',c_int),('curve',Curve),
    ('next',POINTER(PathData)),('childlist',POINTER(PathData)),('sibling',POINTER(PathData)),('priv',c_void_p)]
class State(Structure):
    _fields_ = [('status',c_int),('plist',POINTER(PathData)),('priv',c_void_p)]
class Param(Structure):
    _fields_ = [('turdsize',c_int),('turnpolicy',c_int),('alphamax',c_double),('opticurve',c_int),('opttolerance',c_double)]

try:
    pot=CDLL(find_library('potrace') or 'libpotrace.so.0')
    pot.potrace_param_default.restype=POINTER(Param)
    pot.potrace_param_free.argtypes=[POINTER(Param)]
    pot.potrace_trace.argtypes=[POINTER(Param),POINTER(Bitmap)]
    pot.potrace_trace.restype=POINTER(State)
    pot.potrace_state_free.argtypes=[POINTER(State)]
except OSError:
    # P14-09: no Potrace library (Windows has none by default). Trace with OpenCV instead: the mask's
    # pixel-edge contours, simplified, as smooth quadratic curves through the edges' midpoints.
    pot=None

def num(n):
    return str(round(n,1)).removesuffix('.0')

def trace_cv(mask, speckle):
    import cv2
    m=np.pad(mask.astype(np.uint8),1)
    # Upsample 2x so the contours follow pixel edges (not centres), then halve the coordinates.
    m=cv2.resize(m,None,fx=2,fy=2,interpolation=cv2.INTER_NEAREST)
    contours,_=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE)
    commands=[]
    for c in contours:
        if abs(cv2.contourArea(c))<speckle*4:
            continue
        c=cv2.approxPolyDP(c,1.1,True).reshape(-1,2).astype(float)
        if len(c)<3:
            continue
        pts=(c+0.5)/2-1
        mids=(pts+np.roll(pts,-1,0))/2
        out=['M'+num(mids[-1][0])+' '+num(mids[-1][1])]
        for p,q in zip(pts,mids):
            out.append('Q'+num(p[0])+' '+num(p[1])+' '+num(q[0])+' '+num(q[1]))
        commands.append(''.join(out)+'Z')
    return ''.join(commands)

def trace(mask, speckle):
    if pot is None:
        return trace_cv(mask, speckle)
    h,w=mask.shape
    bits=np.dtype("L").itemsize*8
    dy=(w+bits-1)//bits
    pixels=np.packbits(np.pad(mask,((0,0),(0,dy*bits-w))),axis=1).view(f'>u{bits//8}').astype("L")
    bitmap=Bitmap(w,h,dy,pixels.ctypes.data_as(POINTER(c_ulong)))
    params=pot.potrace_param_default()
    params.contents.turdsize=speckle
    params.contents.opttolerance=.39
    result=pot.potrace_trace(params,byref(bitmap))
    if not result or result.contents.status:
        if result:
            pot.potrace_state_free(result)
        pot.potrace_param_free(params)
        raise RuntimeError('Potrace could not trace a colour mask')
    commands=[]
    p=result.contents.plist
    def coords(point):
        return num(point.x)+' '+num(point.y)
    while p:
        curve=p.contents.curve
        commands.append('M'+coords(curve.c[curve.n-1][2]))
        for i in range(curve.n):
            points=curve.c[i]
            if curve.tag[i]==1:
                commands.append('C'+' '.join(coords(points[k]) for k in range(3)))
            else:
                commands.append('L'+coords(points[1])+' '+coords(points[2]))
        commands.append('Z')
        p=p.contents.next
    pot.potrace_state_free(result)
    pot.potrace_param_free(params)
    return ''.join(commands)

PROFILES = {
    # Bounds, number of colours, minimum region, and Potrace speckle tolerance.
    'face': ((516, 730), 80, 5, 5),
    'hair': ((516, 730), 80, 5, 5),
    'beard': ((442, 575), 62, 7, 7),
    'gear': ((442, 575), 62, 7, 7),
    'reference': ((712, 920), 96, 5, 5),
}


def paint_layers(training, colors, alpha, minimum, speckle, iterations):
    quantized = training.quantize(colors=colors, method=Image.Quantize.MEDIANCUT,
                                  kmeans=iterations, dither=Image.Dither.NONE)
    palette = quantized.getpalette()
    labels = np.full(alpha.shape, -1, dtype=np.int16)
    labels[alpha] = np.asarray(quantized).ravel()[:alpha.sum()]
    counts = np.bincount(labels[alpha])
    output = []
    for index in np.argsort(counts)[::-1]:
        if counts[index] >= minimum:
            commands = trace(labels == index, speckle)
            if commands:
                output.append(('#%02x%02x%02x' % tuple(palette[3*index:3*index+3]), commands))
    return output


def vectorize(source, kind):
    image = Image.open(source).convert('RGBA')
    mask = image.getchannel('A')
    box = mask.point(lambda alpha: 255 if alpha > 135 else 0).getbbox()
    if not box or mask.getextrema()[0] == 255:
        raise ValueError('Provide an isolated subject on a transparent background.')
    x0, y0, x1, y1 = box
    image = image.crop((max(0, x0-4), max(0, y0-4), x1+4, y1+4))
    bounds, colors, minimum, speckle = PROFILES[kind]
    image.thumbnail(bounds, Image.Resampling.LANCZOS)
    width, height = image.size
    rgba = np.asarray(image)
    alpha = rgba[:, :, 3] > 115
    # Extend opaque edge colours before filtering to avoid a dark or pale halo.
    nearest = ndimage.distance_transform_edt(~alpha, return_distances=False, return_indices=True)
    pixels = rgba[nearest[0], nearest[1], :3]
    smooth = Image.fromarray(pixels).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.GaussianBlur(.35))
    inside = np.asarray(smooth)[alpha]
    training = Image.fromarray(np.pad(inside, ((0, (-len(inside)) % width), (0, 0)),
                                     mode='edge').reshape(-1, width, 3))
    record = {
        'width': width, 'height': height, 'silhouette': trace(alpha, 8),
        'underpaint': paint_layers(training, 18, alpha, 1, 6, 2),
        'layers': paint_layers(training, colors, alpha, minimum, speckle, 3),
    }
    if kind == 'beard':
        sprite = image.getchannel('A')
        sprite.thumbnail((150, 150), Image.Resampling.LANCZOS)
        record.update(spriteWidth=sprite.width, spriteHeight=sprite.height,
                      spriteSilhouette=trace(np.asarray(sprite.filter(ImageFilter.MedianFilter(3))) > 128, 3))
    return record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('kind', choices=PROFILES)
    parser.add_argument('source', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    write_study(args.output, vectorize(args.source, args.kind))


if __name__ == '__main__':
    main()

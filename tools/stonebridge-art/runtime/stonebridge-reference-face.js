/* The reference look is a stack of painted vector shapes, prepared once per page. */
(function (root) {
  'use strict';
  const shortHair = 'M0 0H712V415 Q686 468 631 474 L625 442 Q603 405 567 437 Q547 404 535 361 L521 322 Q543 283 518 255 Q488 228 438 239 Q408 247 377 252 Q337 229 304 246 Q281 266 283 303 Q286 340 301 356 Q307 378 277 387 Q291 363 260 345 Q241 333 228 350 Q217 361 195 353 L169 388 Q152 406 139 438 Q101 406 82 449 L76 479 Q24 458 0 411Z';
  let paths;

  function compile() {
    const reference = root.stonebridgeArtwork.get('reference','hero');
    const makeLayers = (layers) => layers.map(([colour, commands]) => [colour, new Path2D(commands)]);
    return {
      silhouette: new Path2D(reference.silhouette),
      underpaint: makeLayers(reference.underpaint),
      colours: makeLayers(reference.layers),
      hair: new Path2D(shortHair),
    };
  }

  const unchanged = (colour) => colour;

  function paintLayers(ctx,layers,width,shade) {
    ctx.lineWidth = width;
    for (const [colour,path] of layers) {
      ctx.fillStyle = shade(colour);
      ctx.fill(path,'evenodd');
      ctx.strokeStyle = ctx.fillStyle;
      ctx.stroke(path);
    }
  }

  function paint(ctx,shade = unchanged) {
    paths ||= compile();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.fillStyle = shade('#633821');
    ctx.fill(paths.silhouette,'evenodd');
    ctx.clip(paths.silhouette,'evenodd');
    paintLayers(ctx,paths.underpaint,1.9,shade);
    paintLayers(ctx,paths.colours,1.1,shade);
    ctx.restore();
  }

  function paintShortHair(ctx,colour) {
    paths ||= compile();
    ctx.save();
    ctx.clip(paths.hair);
    paint(ctx,root.stonebridgeHairColour.palette(colour,'short'));
    ctx.restore();
  }

  function portrait(ctx,width,height,cover) {
    const reference = root.stonebridgeArtwork.get('reference','hero');
    const scale = Math.min(width*.91/reference.width,height*.94/reference.height);
    ctx.save();
    ctx.translate((width-reference.width*scale)*.5,(height-reference.height*scale)*.5);
    ctx.scale(scale,scale);
    if(cover && cover.wear!=='crown') {
      ctx.save();
      root.stonebridgePortraitRig.clipCoveredEars(ctx,cover);
      ctx.clip(new Path2D('M151 235 Q255 176 352 199 Q477 173 555 245 L551 397 Q614 397 631 432 Q642 490 600 548 L555 577 Q556 640 532 688 L538 803 Q375 910 172 803 L175 690 Q151 642 147 573 Q84 544 84 475 Q79 411 149 395Z'));
      paint(ctx);
      ctx.restore();
    }else paint(ctx);
    if(cover)root.stonebridgePortraitRig.headwear(ctx,cover);
    ctx.restore();
  }

  function menu(ctx,width,height,look,cover) {
    return root.stonebridgePortraitRig.paint(ctx,width,height,look,cover);
  }

  root.stonebridgeReferenceFace = { portrait,menu,paintShortHair };
})(window);

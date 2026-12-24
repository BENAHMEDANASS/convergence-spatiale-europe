import { useEffect, useState } from 'react';
import { cancelRender, continueRender, delayRender } from 'remotion';
import { GeoBundle, getCachedGeo, loadGeoBundle } from './geo';

/**
 * Charge (une seule fois, puis cache module) les données géographiques.
 * `delayRender` garantit qu'aucune image n'est capturée avant que la carte
 * vectorielle soit prête, y compris au tout premier rendu.
 */
export const useGeo = (): GeoBundle | null => {
  const [data, setData] = useState<GeoBundle | null>(() => getCachedGeo());
  const [handle] = useState<number | null>(() => (getCachedGeo() ? null : delayRender('geo-data')));

  useEffect(() => {
    if (data) return;
    let alive = true;
    loadGeoBundle()
      .then((bundle) => {
        if (alive) setData(bundle);
        if (handle !== null) continueRender(handle);
      })
      .catch((err) => {
        if (handle !== null) cancelRender(err);
      });
    return () => {
      alive = false;
    };
  }, [data, handle]);

  return data;
};

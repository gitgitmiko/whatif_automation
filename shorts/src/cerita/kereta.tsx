import {createContext, useContext} from 'react';
import {JenisKereta, KERETA_ID, KeretaIndonesia, panjangKereta} from '../kit3d/kereta/armada';
import {Path} from '../mekanisme/dunia';

// The train of a story: one of the Indonesian trains (kit3d/kereta), chosen by the script's `kereta`. A shot draws
// <Train path front frame /> and gets that one; CARS are the cars behind the first, so every kind is about 130 m long.
export const CARS = 5;
export const JenisCerita = createContext<JenisKereta>('argo');
export const jenisDari = (k?: string): JenisKereta => (k && k in KERETA_ID ? (k as JenisKereta) : 'argo');
export const panjang = (k: JenisKereta) => panjangKereta(k, CARS);
export const Train: React.FC<{path: Path; front: number; frame: number; cars?: number}> = ({path, front, frame, cars = CARS}) => <KeretaIndonesia jenis={useContext(JenisCerita)} path={path} front={front} frame={frame} n={cars} />;

import ramenImg from '../assets/images/food_ramen_bowl_1794740137551.jpg';
import burgerImg from '../assets/images/food_smash_burger_1794740139905.jpg';
import matchaImg from '../assets/images/food_matcha_croissant_1794740139944.jpg';
import pastaImg from '../assets/images/food_truffle_pasta_1794740138546.jpg';
import pokeImg from '../assets/images/food_poke_bowl_1794740140690.jpg';
import parcelImg from '../assets/images/campus_parcel_box_1794740140305.jpg';
import type { ImageKey } from '../types';

export const IMAGE_MAP: Record<ImageKey, string> = {
  ramen: ramenImg,
  burger: burgerImg,
  matcha: matchaImg,
  pasta: pastaImg,
  poke: pokeImg,
  parcel: parcelImg,
};

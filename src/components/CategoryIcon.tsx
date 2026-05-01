import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactElement } from 'react';

type IonName = ComponentProps<typeof Ionicons>['name'];

const ALIAS: Record<string, IonName> = {
  cart: 'cart-outline',
  car: 'car-outline',
  home: 'home-outline',
  film: 'film-outline',
  medical: 'medkit-outline',
  'ellipsis-horizontal': 'ellipsis-horizontal',
  cash: 'cash-outline',
  laptop: 'laptop-outline',
  gift: 'gift-outline',
  'add-circle': 'add-circle-outline',
  folder: 'folder-outline',
};

export function CategoryIcon({
  icon,
  color,
  size = 22,
}: {
  icon: string;
  color: string;
  size?: number;
}): ReactElement {
  const name = (ALIAS[icon] ?? 'pricetag-outline') as IonName;
  return <Ionicons name={name} size={size} color={color} />;
}

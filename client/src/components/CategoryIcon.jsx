import { CATEGORY_META } from '../constants.js';
import {
  IconBag,
  IconBook,
  IconBriefcase,
  IconBuilding,
  IconCar,
  IconCircleDots,
  IconFood,
  IconGift,
  IconHeart,
  IconHome,
  IconLaptop,
  IconPercent,
  IconPlane,
  IconPlay,
  IconZap,
} from './Icons.jsx';

const ICONS = {
  food: IconFood,
  home: IconHome,
  car: IconCar,
  bag: IconBag,
  zap: IconZap,
  heart: IconHeart,
  play: IconPlay,
  plane: IconPlane,
  book: IconBook,
  circle: IconCircleDots,
  briefcase: IconBriefcase,
  laptop: IconLaptop,
  building: IconBuilding,
  percent: IconPercent,
  gift: IconGift,
};

const ICON_SIZE = { sm: 16, md: 18, lg: 22 };

export default function CategoryIcon({ category, size = 'md' }) {
  const meta = CATEGORY_META[category] ?? CATEGORY_META.Other;
  const Icon = ICONS[meta.icon] ?? IconCircleDots;
  return (
    <span className={`cat-tile cat-tile-${size} tone-${meta.tone}`} aria-hidden="true">
      <Icon size={ICON_SIZE[size] ?? 18} />
    </span>
  );
}

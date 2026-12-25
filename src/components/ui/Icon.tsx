import React from 'react';
import {Image} from 'react-native';
import {useTheme} from '../../state/settings';
import {ColorName} from './Txt';

/** White line icons, coloured when drawn. */
const ICONS = {
  arrowDown: require('../../assets/icons/arrow_down.png'),
  backspace: require('../../assets/icons/backspace.png'),
  cart: require('../../assets/icons/cart.png'),
  cash: require('../../assets/icons/cash.png'),
  chart: require('../../assets/icons/chart.png'),
  check: require('../../assets/icons/check.png'),
  close: require('../../assets/icons/close.png'),
  deposit: require('../../assets/icons/deposit.png'),
  drop: require('../../assets/icons/drop.png'),
  filter: require('../../assets/icons/filter.png'),
  home: require('../../assets/icons/home.png'),
  in: require('../../assets/icons/in.png'),
  left: require('../../assets/icons/left.png'),
  list: require('../../assets/icons/list.png'),
  lock: require('../../assets/icons/lock.png'),
  mark: require('../../assets/icons/mark.png'),
  message: require('../../assets/icons/message.png'),
  other: require('../../assets/icons/other.png'),
  out: require('../../assets/icons/out.png'),
  phone: require('../../assets/icons/phone.png'),
  plus: require('../../assets/icons/plus.png'),
  right: require('../../assets/icons/right.png'),
  search: require('../../assets/icons/search.png'),
  settings: require('../../assets/icons/settings.png'),
  shield: require('../../assets/icons/shield.png'),
  swap: require('../../assets/icons/swap.png'),
  wallet: require('../../assets/icons/wallet.png'),
};
export type IconName = keyof typeof ICONS;

interface IconProps {
  name: IconName;
  size?: number;
  color?: ColorName;
}

export const Icon: React.FC<IconProps> = ({
  name,
  size = 20,
  color = 'ink',
}) => {
  const colors = useTheme();
  return (
    <Image
      source={ICONS[name]}
      fadeDuration={0}
      style={{width: size, height: size, tintColor: colors[color]}}
    />
  );
};

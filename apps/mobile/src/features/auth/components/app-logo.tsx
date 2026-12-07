import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";
import Animated from "react-native-reanimated";
import Svg, { Ellipse, Path } from "react-native-svg";
import { useCSSVariable } from "uniwind";

import { APP_LOGO_CLOUD_PATH, APP_LOGO_EYES, APP_LOGO_HORN_PATH, APP_LOGO_SIZE, type AppLogoEye } from "@mesthibot/brand/app-logo-shape";

import { type AppLogoAnimation, useAppLogoMotion } from "@/features/auth/components/use-app-logo-motion";
import { useText } from "@/shared/lib/text";

export interface AppLogoProps {
  animation?: AppLogoAnimation;
  interactive?: boolean;
  size?: number;
}

const VIEWBOX_SIZE = APP_LOGO_SIZE;

function resolveColor(value: string | number | undefined, fallback: string): string {
  return String(value ?? fallback);
}

export function AppLogo({ animation = "none", interactive = false, size = VIEWBOX_SIZE }: AppLogoProps) {
  const { t } = useText();
  const backgroundColor = resolveColor(useCSSVariable("--mesthibot-logo-production"), "#ff9a3d");
  const eyeColor = resolveColor(useCSSVariable("--mesthibot-logo-eye"), "#040007");
  const { handlePressIn, leftEyeAnimatedStyle, rightEyeAnimatedStyle } = useAppLogoMotion({ animation, size });
  const eyeLayerStyle = {
    height: size,
    left: 0,
    position: "absolute" as const,
    top: 0,
    width: size,
  };
  const eye = (shape: AppLogoEye, animatedStyle: ComponentProps<typeof Animated.View>["style"]) => (
    <Animated.View
      pointerEvents="none"
      style={[
        eyeLayerStyle,
        { transformOrigin: [(shape.cx * size) / VIEWBOX_SIZE, (shape.cy * size) / VIEWBOX_SIZE, 0] },
        animatedStyle,
      ]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}>
        <Ellipse cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} fill={eyeColor} />
      </Svg>
    </Animated.View>
  );

  const logo = (
    <View
      style={{ height: size, width: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}>
        <Path d={APP_LOGO_CLOUD_PATH} fill={backgroundColor} />
        <Path d={APP_LOGO_HORN_PATH} fill={eyeColor} />
      </Svg>

      {eye(APP_LOGO_EYES.left, leftEyeAnimatedStyle)}

      {eye(APP_LOGO_EYES.right, rightEyeAnimatedStyle)}
    </View>
  );

  if (!interactive) return logo;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t("mobile.auth.logo.animate")}
      accessibilityHint={t("mobile.auth.logo.animateHint")}
      onPressIn={handlePressIn}
      pressRetentionOffset={12}
    >
      {logo}
    </Pressable>
  );
}

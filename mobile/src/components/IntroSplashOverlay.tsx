import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Image, Pressable, StyleSheet } from 'react-native';

const BITE_INTRO_IMAGE = require('../../assets/images/bite_intro.png');

interface IntroSplashOverlayProps {
  visible: boolean;
  onFinished: () => void;
}

export function IntroSplashOverlay({ visible, onFinished }: IntroSplashOverlayProps) {
  const opacity = useRef(new Animated.Value(1)).current;
  const imgOpacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const doneRef = useRef(false);

  useEffect(() => {
    if (!visible) return;
    doneRef.current = false;
    opacity.setValue(1);
    imgOpacity.setValue(0);
    scale.setValue(0.96);

    const anim = Animated.sequence([
      Animated.parallel([
        Animated.timing(imgOpacity, {
          toValue: 1,
          duration: 620,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1.04,
          duration: 2100,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 520,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]);

    anim.start(({ finished }) => {
      if (finished && !doneRef.current) {
        doneRef.current = true;
        onFinished();
      }
    });

    return () => anim.stop();
  }, [visible, opacity, imgOpacity, scale, onFinished]);

  if (!visible) return null;

  const dismiss = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onFinished();
  };

  return (
    <Animated.View style={[styles.overlay, { opacity }]} pointerEvents="auto">
      <Pressable style={styles.press} onPress={dismiss}>
        <Animated.View
          style={[
            styles.imgWrap,
            {
              opacity: imgOpacity,
              transform: [{ scale }],
            },
          ]}
        >
          <Image
            source={BITE_INTRO_IMAGE}
            style={styles.img}
            resizeMode="contain"
          />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 200,
    elevation: 200,
    backgroundColor: '#000000',
  },
  press: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imgWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  img: {
    width: '100%',
    height: '100%',
  },
});

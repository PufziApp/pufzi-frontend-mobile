import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, View, AccessibilityInfo } from 'react-native'
import { Icon, Text, useTheme } from 'react-native-paper'

const padSize = 42
const liftDistance = 6
const toes = [
  { x: -3, y: -4, angle: -32 },
  { x: 8, y: -12, angle: -12 },
  { x: 23, y: -12, angle: 12 },
  { x: 34, y: -4, angle: 32 },
]

type Props<T extends string> = {
  items: readonly { key: T; label: string; icon: string }[]
  value: T
  onChange: (key: T) => void
}

export function PufziTabBar<T extends string>({ items, value, onChange }: Props<T>) {
  const { colors, dark } = useTheme()
  const [width, setWidth] = useState(0)
  const [reduce, setReduce] = useState(true)
  const position = useRef(new Animated.Value(0)).current
  const cell = width / items.length
  const target = items.findIndex(item => item.key === value)
  useEffect(() => {
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    AccessibilityInfo.isReduceMotionEnabled().then(setReduce)
    return () => subscription.remove()
  }, [])
  useEffect(() => {
    if (reduce) {
      position.setValue(target)
      return
    }
    const motion = Animated.spring(position, {
      toValue: target,
      damping: 18,
      stiffness: 260,
      mass: 0.85,
      useNativeDriver: true,
    })
    motion.start()
    return () => motion.stop()
  }, [position, target, reduce])
  const stops = items.flatMap((_, i) => (i ? [i - 0.5, i] : [0]))
  const stretch = position.interpolate({
    inputRange: stops,
    outputRange: stops.map(i => (Number.isInteger(i) ? 1 : 1.32)),
    extrapolate: 'clamp',
  })
  return (
    <View
      style={{
        marginHorizontal: 10,
        marginTop: 24,
        marginBottom: 10,
        paddingHorizontal: 6,
        borderRadius: 40,
        backgroundColor: colors.surface + 'B8',
        backgroundImage:
          'linear-gradient(165deg,' +
          colors.surface +
          ' 0%, ' +
          colors.surface +
          '66 62%, ' +
          colors.primaryContainer +
          '55 100%)',
        borderWidth: 1,
        borderColor: dark ? colors.primary + '55' : colors.surface,
        boxShadow: '0px 6px 16px ' + colors.onSurface + (dark ? '0A' : '17'),
      }}
    >
      <View
        accessibilityRole="tablist"
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        style={{ flexDirection: 'row' }}
      >
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',

            top: -liftDistance,
            left: (cell - padSize) / 2,
            width: padSize,
            height: padSize,
            opacity: width ? 1 : 0,
            transform: [{ translateX: Animated.multiply(position, cell) }, { scaleX: stretch }],
          }}
        >
          {toes.map(({ x, y, angle }) => (
            <View
              key={x}
              style={{
                position: 'absolute',
                left: x,
                top: y,
                width: 11,
                height: 14,
                borderRadius: 7,
                backgroundColor: colors.primary,
                transform: [{ rotate: angle + 'deg' }],
                borderWidth: 1,
                borderColor: colors.surface,
              }}
            />
          ))}
          <View
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: padSize,
              height: padSize,
              borderTopLeftRadius: 21,
              borderTopRightRadius: 21,
              borderBottomLeftRadius: 16,
              borderBottomRightRadius: 16,
              backgroundColor: colors.primaryContainer,
              borderColor: colors.surface,
              borderWidth: 1.5,
              boxShadow: '0px 3px 7px ' + colors.primary + '36',
            }}
          />
        </Animated.View>
        {items.map(({ key, label, icon }, index) => {
          const lift = position.interpolate({
            inputRange: [index - 1, index, index + 1],
            outputRange: [0, -liftDistance, 0],
            extrapolate: 'clamp',
          })

          const active = key === value
          return (
            <Pressable
              key={key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: active }}
              onPress={() => onChange(key)}
              style={({ pressed }) => ({
                flex: 1,
                paddingBottom: 8,
                alignItems: 'center',
                justifyContent: 'flex-start',
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Animated.View
                style={{
                  height: padSize,
                  width: padSize,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ translateY: lift }],
                }}
              >
                <Icon
                  source={icon}
                  size={24}
                  color={active ? colors.onSurface : colors.onSurfaceVariant}
                />
              </Animated.View>
              <Text
                variant="labelSmall"
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  color: active ? colors.onSurface : colors.onSurfaceVariant,
                  fontWeight: active ? '800' : '500',
                }}
              >
                {label}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

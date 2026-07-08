import { useCallback, useEffect, useRef, useState } from "react";
import { Audio, AVPlaybackStatus } from "expo-av";
import { resolvePlayableUri } from "../storage/audioCache";

export type PlayerStatus = "idle" | "loading" | "playing" | "paused" | "error";

export function usePlayer(reciterIdentifier: string) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [currentAyah, setCurrentAyah] = useState<number | null>(null);
  const [positionMillis, setPositionMillis] = useState(0);
  const [durationMillis, setDurationMillis] = useState(0);
  const [isFromCache, setIsFromCache] = useState(false);
  const onFinishRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    Audio.setAudioModeAsync({
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
      shouldDuckAndroid: true,
    });
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  const onPlaybackStatusUpdate = useCallback((s: AVPlaybackStatus) => {
    if (!s.isLoaded) {
      if (s.error) setStatus("error");
      return;
    }
    setPositionMillis(s.positionMillis);
    setDurationMillis(s.durationMillis ?? 0);
    setStatus(s.isPlaying ? "playing" : "paused");
    if (s.didJustFinish) {
      onFinishRef.current?.();
    }
  }, []);

  const play = useCallback(
    async (ayahGlobalNumber: number, onFinish?: () => void) => {
      try {
        setStatus("loading");
        onFinishRef.current = onFinish ?? null;
        if (soundRef.current) {
          await soundRef.current.unloadAsync();
          soundRef.current = null;
        }
        const { uri, isLocal } = await resolvePlayableUri(
          reciterIdentifier,
          ayahGlobalNumber
        );
        setIsFromCache(isLocal);
        const { sound } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true },
          onPlaybackStatusUpdate
        );
        soundRef.current = sound;
        setCurrentAyah(ayahGlobalNumber);
      } catch (e) {
        setStatus("error");
      }
    },
    [reciterIdentifier, onPlaybackStatusUpdate]
  );

  const pause = useCallback(async () => {
    await soundRef.current?.pauseAsync();
  }, []);

  const resume = useCallback(async () => {
    await soundRef.current?.playAsync();
  }, []);

  const stop = useCallback(async () => {
    await soundRef.current?.stopAsync();
    setCurrentAyah(null);
    setStatus("idle");
  }, []);

  const seekTo = useCallback(async (millis: number) => {
    await soundRef.current?.setPositionAsync(millis);
  }, []);

  return {
    status,
    currentAyah,
    positionMillis,
    durationMillis,
    isFromCache,
    play,
    pause,
    resume,
    stop,
    seekTo,
  };
}

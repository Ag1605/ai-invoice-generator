
import { useEffect, useRef, useState } from "react";
import "./DashboardEffects.css";

const DashboardEffects = ({ showMusic = true }) => {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // Create snowfall particles once when the component mounts
  useEffect(() => {
    const snowContainer = document.querySelector(".snowfall-container");

    if (!snowContainer) return;

    const snowflakes = [];

    for (let i = 0; i < 45; i++) {
      const snowflake = document.createElement("span");

      snowflake.className = "snowflake";
      snowflake.style.left = `${Math.random() * 100}%`;
      snowflake.style.animationDuration = `${6 + Math.random() * 12}s`;
      snowflake.style.animationDelay = `${Math.random() * 10}s`;
      snowflake.style.opacity = `${0.3 + Math.random() * 0.7}`;
      snowflake.style.fontSize = `${4 + Math.random() * 7}px`;

      snowflake.textContent = "❄";

      snowContainer.appendChild(snowflake);
      snowflakes.push(snowflake);
    }

    return () => {
      snowflakes.forEach((snowflake) => snowflake.remove());
    };
  }, []);
// Pause music when the music control is hidden or component unmounts
useEffect(() => {
  if (!showMusic && audioRef.current) {
    audioRef.current.pause();
    setIsPlaying(false);
  }
}, [showMusic]);

  // Play or pause background music
  const toggleMusic = async () => {
    const audio = audioRef.current;

    if (!audio) return;

    try {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        await audio.play();
        setIsPlaying(true);
      }
    } catch (error) {
      console.error("Unable to play background music:", error);
      setIsPlaying(false);
    }
  };

  return (
    <>
      <div className="snowfall-container" aria-hidden="true" />

      {showMusic && (
  <>
    <audio
      ref={audioRef}
      src="/audio/ambient.mp3"
      loop
      preload="none"
    />

    <button
      type="button"
      className="music-toggle-button"
      onClick={toggleMusic}
      aria-label={
        isPlaying
          ? "Pause background music"
          : "Play background music"
      }
    >
      {isPlaying ? "🔊 Music On" : "🎵 Play Music"}
    </button>
  </>
)}
    </>
  );
};

export default DashboardEffects;
 
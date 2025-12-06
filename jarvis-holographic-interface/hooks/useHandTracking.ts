import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandResults } from '../types';

export const useHandTracking = (videoRef: React.RefObject<HTMLVideoElement>, canvasRef: React.RefObject<HTMLCanvasElement>) => {
  const [loading, setLoading] = useState(true);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const requestRef = useRef<number>();
  const [results, setResults] = useState<HandResults | null>(null);

  useEffect(() => {
    const initHandLandmarker = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });
        landmarkerRef.current = landmarker;
        setLoading(false);
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        setLoading(false);
      }
    };

    initHandLandmarker();

    return () => {
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
      }
    };
  }, []);

  const drawSkeleton = (landmarks: any[][], ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#00ffff";
    ctx.fillStyle = "#ffffff";

    const connections = HandLandmarker.HAND_CONNECTIONS;

    for (const landmarksList of landmarks) {
      for (const connection of connections) {
        const start = landmarksList[connection.start];
        const end = landmarksList[connection.end];
        ctx.beginPath();
        ctx.moveTo(start.x * ctx.canvas.width, start.y * ctx.canvas.height);
        ctx.lineTo(end.x * ctx.canvas.width, end.y * ctx.canvas.height);
        ctx.stroke();
      }
      for (const landmark of landmarksList) {
        ctx.beginPath();
        ctx.arc(landmark.x * ctx.canvas.width, landmark.y * ctx.canvas.height, 2, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
  };

  useEffect(() => {
    const predict = () => {
      if (videoRef.current && videoRef.current.readyState >= 2 && landmarkerRef.current && canvasRef.current) {
        // Prepare canvas
        const video = videoRef.current;
        const canvas = canvasRef.current;
        
        if (canvas.width !== video.videoWidth) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
        }

        const nowInMs = Date.now();
        const detection = landmarkerRef.current.detectForVideo(video, nowInMs);
        
        if (detection.landmarks) {
            // Draw
            const ctx = canvas.getContext('2d');
            if (ctx) {
                // Mirror the context to match the mirrored video
                ctx.save();
                ctx.scale(-1, 1);
                ctx.translate(-canvas.width, 0);
                drawSkeleton(detection.landmarks, ctx);
                ctx.restore();
            }

            // Map results for logic
            // Note: MediaPipe Hands outputs 'Left' for the hand that appears on the left side of the input image.
            // Since we mirror the video for self-view, 'Left' becomes visually 'Right'.
            // However, we want logical interaction.
            // Left Hand (visually on left, user's right hand in mirrored view?)
            // Let's stick to: "handedness" tells us which hand it is physically.
            // If I raise my LEFT hand, MediaPipe (on mirrored video) says "Left".
            
            const processedResults: HandResults = {
                landmarks: detection.landmarks,
                handedness: detection.handedness.map(h => ({
                    index: h[0].index,
                    score: h[0].score,
                    categoryName: h[0].categoryName as 'Left' | 'Right'
                }))
            };
            setResults(processedResults);
        }
      }
      requestRef.current = requestAnimationFrame(predict);
    };

    if (!loading) {
      predict();
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [loading, videoRef, canvasRef]);

  return { loading, results };
};
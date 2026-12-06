'use client';
import { cn } from '@/lib/utils';
import React, { useEffect, useRef } from 'react';

type DottedSurfaceProps = Omit<React.ComponentProps<'div'>, 'ref'>;

export function DottedSurface({ className, ...props }: DottedSurfaceProps) {
	const containerRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!containerRef.current) return;

		const container = containerRef.current;
		let disposed = false;
		let cleanup: (() => void) | null = null;

		// three.js (~600KB) sayfa paketine dahil edilmez; ihtiyaç anında yüklenir
		import('three').then((THREE) => {
			if (disposed) return;

			const width = container.clientWidth || 600;
			const height = container.clientHeight || 400;

			const SEPARATION = 100;
			const AMOUNTX = 30;
			const AMOUNTY = 30;

			const scene = new THREE.Scene();

			const camera = new THREE.PerspectiveCamera(60, width / height, 1, 10000);
			camera.position.set(0, 355, 1000);

			const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1.5 : 2));
			renderer.setSize(width, height);
			renderer.setClearColor(0xffffff, 1);

			container.appendChild(renderer.domElement);

			const positions: number[] = [];
			const colors: number[] = [];
			const geometry = new THREE.BufferGeometry();

			for (let ix = 0; ix < AMOUNTX; ix++) {
				for (let iy = 0; iy < AMOUNTY; iy++) {
					positions.push(
						ix * SEPARATION - (AMOUNTX * SEPARATION) / 2,
						0,
						iy * SEPARATION - (AMOUNTY * SEPARATION) / 2,
					);
					colors.push(0, 0, 0);
				}
			}

			geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
			geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

			const material = new THREE.PointsMaterial({
				size: 6,
				vertexColors: true,
				transparent: true,
				opacity: 0.85,
				sizeAttenuation: true,
			});

			const points = new THREE.Points(geometry, material);
			scene.add(points);

			let count = 0;
			let animationId = 0;
			let running = false;

			const renderFrame = () => {
				const posAttr = geometry.attributes.position;
				const arr = posAttr.array as Float32Array;
				let i = 0;
				for (let ix = 0; ix < AMOUNTX; ix++) {
					for (let iy = 0; iy < AMOUNTY; iy++) {
						arr[i * 3 + 1] =
							Math.sin((ix + count) * 0.3) * 50 +
							Math.sin((iy + count) * 0.5) * 50;
						i++;
					}
				}
				posAttr.needsUpdate = true;
				renderer.render(scene, camera);
			};

			const animate = () => {
				animationId = requestAnimationFrame(animate);
				renderFrame();
				count += 0.03;
			};

			const play = () => { if (!running) { running = true; animate(); } };
			const pause = () => { running = false; cancelAnimationFrame(animationId); };

			// Ekran dışındayken GPU'yu boşuna çalıştırma
			renderFrame();
			const io = new IntersectionObserver(([e]) => {
				if (e?.isIntersecting && !document.hidden) play(); else pause();
			});
			io.observe(container);
			const onVisibility = () => {
				if (document.hidden) pause();
				else if (container.getBoundingClientRect().bottom > 0 && container.getBoundingClientRect().top < window.innerHeight) play();
			};
			document.addEventListener('visibilitychange', onVisibility);

			const handleResize = () => {
				const w = container.clientWidth;
				const h = container.clientHeight;
				camera.aspect = w / h;
				camera.updateProjectionMatrix();
				renderer.setSize(w, h);
				if (!running) renderFrame();
			};

			window.addEventListener('resize', handleResize);

			cleanup = () => {
				io.disconnect();
				document.removeEventListener('visibilitychange', onVisibility);
				window.removeEventListener('resize', handleResize);
				pause();
				geometry.dispose();
				material.dispose();
				renderer.dispose();
				if (container.contains(renderer.domElement)) {
					container.removeChild(renderer.domElement);
				}
			};
		});

		return () => {
			disposed = true;
			cleanup?.();
		};
	}, []);

	return (
		<div
			ref={containerRef}
			className={cn('absolute inset-0 w-full h-full', className)}
			{...props}
		/>
	);
}

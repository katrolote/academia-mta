// Animaciones con GSAP. Si GSAP no carga o la persona prefiere menos
// movimiento, la página se ve completa y quieta.
document.documentElement.classList.remove("espera");

if (window.gsap) {
  gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, SplitText);

  // Anima cada elemento al entrar en pantalla, tanto al bajar como al subir.
  // Se oculta solo cuando ya salió por completo, así nunca desaparece a la vista.
  // sentido: 1 = entra desde abajo (al bajar), -1 = entra desde arriba (al subir).
  function enDosSentidos(elementos, ocultar, mostrar) {
    const ocultos = new Map();
    const enPantalla = (el) => {
      const r = el.getBoundingClientRect();
      return r.top < innerHeight && r.bottom > 0;
    };
    const esconder = (grupo, sentido) => grupo.forEach((el) => {
      ocultos.set(el, sentido);
      ocultar(el, sentido);
    });
    const revelar = (grupo) => {
      const nuevos = grupo.filter((el) => ocultos.has(el));
      if (!nuevos.length) return;
      if (ocultos.get(nuevos[0]) < 0) nuevos.reverse();
      nuevos.forEach((el) => ocultos.delete(el));
      mostrar(nuevos);
    };

    esconder(elementos, 1);
    ScrollTrigger.batch(elementos, {
      start: "top 90%", end: "bottom 10%", onEnter: revelar, onEnterBack: revelar,
    });
    ScrollTrigger.batch(elementos, {
      start: "top bottom", end: "bottom top",
      // El aviso llega agrupado y algo tarde: si el elemento ya volvió, no se oculta.
      onLeave: (g) => esconder(g.filter((el) => !enPantalla(el)), -1),
      onLeaveBack: (g) => esconder(g.filter((el) => !enPantalla(el)), 1),
    });

    // Repaso al detenerse o recalcular: nada visible queda oculto.
    const repasar = () => revelar([...ocultos.keys()].filter(enPantalla));
    const avisos = ["scrollEnd", "refresh"];
    avisos.forEach((aviso) => ScrollTrigger.addEventListener(aviso, repasar));
    return {
      sentido: (el) => ocultos.get(el),
      quitar: () => avisos.forEach((aviso) => ScrollTrigger.removeEventListener(aviso, repasar)),
    };
  }

  gsap.matchMedia().add(
    {
      movimiento: "(prefers-reduced-motion: no-preference)",
      amplio: "(min-width: 721px)",
      raton: "(hover: hover) and (pointer: fine)",
    },
    ({ conditions: { movimiento, amplio, raton } }) => {
      if (!movimiento) return;
      const limpiezas = [];

      // 1. Portada: el escudo se arma por partes, también al volver a subir.
      const armado = gsap.timeline({ defaults: { ease: "power3.out" } })
        .from(".capa-fondo", { autoAlpha: 0, scale: 0.9, duration: 0.6 }, 0)
        .from(".capa-borde path", { drawSVG: "50% 50%", duration: 0.9, ease: "power2.inOut" }, 0.25)
        .from(".letra", { autoAlpha: 0, y: (i) => (i ? 160 : -160), duration: 0.7, stagger: 0.12 }, 0.8);
      ScrollTrigger.create({
        trigger: ".escudo-lejos",
        start: 0,
        end: "bottom top",
        onLeave: () => armado.pause(0),
        onEnterBack: () => armado.play(),
      });

      // 2. Escudo con profundidad: se aleja al bajar y se inclina con el mouse.
      gsap.to(".escudo-lejos", {
        scale: 0.72,
        yPercent: amplio ? 22 : 8,
        ease: "none",
        scrollTrigger: { trigger: ".portada", start: "top top", end: "bottom top", scrub: 0.6 },
      });

      if (raton && amplio) {
        const portada = document.querySelector(".portada");
        const girarX = gsap.quickTo(".escudo", "rotationX", { duration: 0.6, ease: "power3" });
        const girarY = gsap.quickTo(".escudo", "rotationY", { duration: 0.6, ease: "power3" });
        const mover = (e) => {
          girarY((e.clientX / innerWidth - 0.5) * 34);
          girarX((0.5 - e.clientY / innerHeight) * 26);
        };
        const soltar = () => { girarX(0); girarY(0); };
        portada.addEventListener("pointermove", mover);
        portada.addEventListener("pointerleave", soltar);
        limpiezas.push(() => {
          portada.removeEventListener("pointermove", mover);
          portada.removeEventListener("pointerleave", soltar);
        });
      }

      // 3. Títulos: suben (o bajan) línea por línea.
      const lineas = new Map();
      const titulos = gsap.utils.toArray("h1, h2, .paso h3");
      let controlTitulos;
      titulos.forEach((titulo) => SplitText.create(titulo, {
        type: "lines",
        mask: "lines",
        linesClass: "linea",
        autoSplit: true,
        onSplit: (s) => {
          lineas.set(titulo, s.lines);
          const sentido = controlTitulos?.sentido(titulo);
          if (sentido) gsap.set(s.lines, { yPercent: 110 * sentido });
        },
      }));
      controlTitulos = enDosSentidos(titulos,
        (el, sentido) => gsap.set(lineas.get(el), { yPercent: 110 * sentido, overwrite: true }),
        (grupo) => gsap.to(grupo.flatMap((el) => lineas.get(el)), {
          yPercent: 0, duration: 0.9, stagger: 0.12, ease: "power3.out", overwrite: true,
        }));

      // 4. Grados y materias: se dibujan las líneas y entran los nombres.
      const renglones = gsap.utils.toArray(".lista, .lista li");
      const nombre = (el) => el.querySelector(":scope > span");
      // Cada lista va por su cuenta para que ambas entren a la vez.
      const controlRenglones = gsap.utils.toArray(".lista").map((lista) => enDosSentidos([lista, ...lista.children],
        (el, sentido) => {
          gsap.set(el, { "--linea": 0, overwrite: true });
          if (nombre(el)) gsap.set(nombre(el), { yPercent: 180 * sentido, overwrite: true });
        },
        (grupo) => {
          gsap.to(grupo, {
            "--linea": 1, duration: 0.7, stagger: 0.05, ease: "power2.inOut", overwrite: true,
          });
          const nombres = grupo.map(nombre).filter(Boolean);
          if (nombres.length) gsap.to(nombres, {
            yPercent: 0, duration: 0.7, stagger: 0.05, delay: 0.1, ease: "power3.out", overwrite: true,
          });
        }));

      // 5. Equipo: las fotos se descubren como una cortina.
      const retratos = gsap.utils.toArray(".retrato");
      const controlRetratos = enDosSentidos(retratos,
        (el, sentido) => gsap.set(el, {
          clipPath: sentido > 0 ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)", overwrite: true,
        }),
        (grupo) => gsap.to(grupo, {
          clipPath: "inset(0% 0% 0% 0%)", duration: amplio ? 0.9 : 0.6, stagger: 0.1,
          ease: "power3.inOut", overwrite: true,
        }));
      if (amplio) {
        retratos.forEach((r) => gsap.fromTo(r.firstElementChild,
          { yPercent: -5, scale: 1.12 },
          { yPercent: 5, scale: 1.12, ease: "none", scrollTrigger: { trigger: r, scrub: true } }));
      }

      // 6. Frase de portada, nombres del equipo y contacto: movimiento corto.
      const suaves = gsap.utils.toArray(".portada p, .paso p, .tarjeta h3, .correo, footer p");
      const controlSuaves = enDosSentidos(suaves,
        (el, sentido) => gsap.set(el, { opacity: 0, y: 16 * sentido, overwrite: true }),
        (grupo) => gsap.to(grupo, {
          opacity: 1, y: 0, duration: 0.8, stagger: 0.1, ease: "power2.out", overwrite: true,
        }));

      // 7. Contacto: el fondo marino sube y cubre la pantalla.
      gsap.fromTo("footer",
        { clipPath: amplio ? "inset(12% 8% 0% 8% round 6px)" : "inset(8% 5% 0% 5% round 6px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          ease: "none",
          scrollTrigger: { trigger: "footer", start: "top bottom", end: "top 55%", scrub: true },
        });

      return () => {
        limpiezas.forEach((f) => f());
        [controlTitulos, ...controlRenglones, controlRetratos, controlSuaves].forEach((c) => c.quitar());
        const nombres = renglones.map(nombre).filter(Boolean);
        gsap.killTweensOf([...renglones, ...nombres, ...retratos, ...suaves]);
        gsap.set([...renglones, ...nombres, ...retratos, ...suaves], { clearProps: "all" });
      };
    }
  );
}

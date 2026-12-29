const $ = (id) => document.getElementById(id);

function crear(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function tarjeta({ nombre, foto }) {
  const c = crear("li", "tarjeta");
  const retrato = crear("div", "retrato");
  if (foto) {
    const img = crear("img");
    img.src = foto;
    img.alt = `Foto de ${nombre}`;
    img.width = 400;
    img.height = 500;
    img.loading = "lazy";
    retrato.append(img);
  } else {
    retrato.append(crear("div", "sin-foto", "Foto pendiente"));
  }
  c.append(retrato, crear("h3", "", nombre));
  return c;
}

function renglon(texto) {
  const li = crear("li");
  li.append(crear("span", "", texto));
  return li;
}

$("lista-grados").append(...ACADEMIA.grados.map(renglon));
$("lista-materias").append(...ACADEMIA.materias.map(renglon));
$("tarjetas").append(...ACADEMIA.equipo.map(tarjeta));

$("correo").textContent = ACADEMIA.correo;
$("correo").href = `mailto:${ACADEMIA.correo}`;

const mensaje = "Hola, quiero información sobre las tutorías de Academia MTA.";
document.querySelectorAll("[data-wa]").forEach((a) => {
  a.href = `https://wa.me/${ACADEMIA.whatsapp}?text=${encodeURIComponent(mensaje)}`;
  a.target = "_blank";
  a.rel = "noopener";
});

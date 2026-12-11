const mongoose = require('mongoose');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../variables.env') });

const Prestacion = require('../models/Prestacion');
const Profesional = require('../models/Profesional');
const ObraSocialArancel = require('../models/ObraSocialArancel');
const Paciente = require('../models/Paciente');

async function run() {
  try {
    console.log('Conectando a MongoDB:', process.env.DB_MONGO ? 'URI encontrada' : 'NO URI');
    await mongoose.connect(process.env.DB_MONGO);
    console.log('Conexión a MongoDB exitosa!');

    // 1. Sembrar las prestaciones del nomenclador
    const jsonPath = path.join(__dirname, '../data/nomenclador.json');
    const nomencladorJson = require(jsonPath);
    console.log(`Leídas ${nomencladorJson.length} prácticas del nomenclador JSON.`);

    const existingCount = await Prestacion.countDocuments();
    if (existingCount === 0) {
      await Prestacion.insertMany(nomencladorJson);
      console.log(`Insertadas ${nomencladorJson.length} prestaciones en MongoDB.`);
    } else {
      const bulkOps = nomencladorJson.map((p) => ({
        updateOne: {
          filter: { item: p.item },
          update: {
            $set: {
              item: p.item,
              codigo: p.codigo,
              descripcion: p.descripcion,
              honorarios: p.honorarios,
              gastos: p.gastos,
              medicacion: p.medicacion,
              total: p.total,
              activo: true
            }
          },
          upsert: true
        }
      }));
      await Prestacion.bulkWrite(bulkOps);
      console.log(`Sincronizadas ${nomencladorJson.length} prestaciones en MongoDB.`);
    }

    const totalPrestaciones = await Prestacion.countDocuments({ activo: true });
    console.log(`Total de prestaciones activas en BD: ${totalPrestaciones}`);

    // 2. Sembrar colección de Profesionales (Staff + Matrículas)
    const profPath = path.join(__dirname, '../data/profesionales.json');
    const profesionalesJson = require(profPath);
    const profOps = profesionalesJson.map((p) => ({
      updateOne: {
        filter: { matricula: `${p.matricula}`.trim() },
        update: {
          $set: {
            matricula: `${p.matricula}`.trim(),
            nombre: p.nombre,
            especialidad: p.especialidad,
            subespecialidad: p.subespecialidad || '',
            dedicacion: p.dedicacion || '',
            tipoAtencion: p.tipoAtencion || '',
            vigenciaEspecialidad: p.vigenciaEspecialidad || '',
            activo: true
          }
        },
        upsert: true
      }
    }));
    await Profesional.bulkWrite(profOps);
    const totalProf = await Profesional.countDocuments({ activo: true });
    console.log(`Total de profesionales activos en colección 'profesionales': ${totalProf}`);

    // 3. Sembrar colección de Obras Sociales de Arancelamiento + Observaciones
    const osPath = path.join(__dirname, '../data/obrasSocialesArancel.json');
    const obrasJson = require(osPath);
    const osOps = obrasJson.map((o) => ({
      updateOne: {
        filter: { nombre: o.nombre.trim() },
        update: {
          $set: {
            nombre: o.nombre.trim(),
            observacion: o.observacion || '',
            activo: true
          }
        },
        upsert: true
      }
    }));
    await ObraSocialArancel.bulkWrite(osOps);
    const totalOs = await ObraSocialArancel.countDocuments({ activo: true });
    console.log(`Total de obras sociales en colección 'obras_sociales_arancel': ${totalOs}`);

    // 4. Crear usuario nuevo para Arancelamiento (si no existe ya)
    const existingAra = await Paciente.findOne({ rol: 'arancelamiento' });
    if (existingAra) {
      console.log(`Usuario de arancelamiento ya existe: ${existingAra.nombre} (DNI: ${existingAra.dni})`);
    } else {
      let dniNuevo = 77777777;
      while (await Paciente.exists({ dni: dniNuevo })) {
        dniNuevo++;
      }
      const passwordPlano = 'arancelamiento2026';
      const passwordHash = bcrypt.hashSync(passwordPlano, 12);

      const nuevoUsuario = new Paciente({
        dni: dniNuevo,
        nombre: 'ARANCELAMIENTO',
        telefono: '5492974974666',
        email: 'arancelamiento@hdlh.gob.ar',
        passw: passwordHash,
        rol: 'arancelamiento',
        strikes: 0
      });

      await nuevoUsuario.save();
      console.log(`Usuario ARANCELAMIENTO creado exitosamente -> DNI: ${dniNuevo} | Pass: ${passwordPlano}`);
    }

    console.log('Seed de Arancelamiento completado con éxito!');
  } catch (err) {
    console.error('Error durante el seed de arancelamiento:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

run();

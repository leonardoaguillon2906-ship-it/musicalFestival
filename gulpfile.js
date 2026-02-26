import path from 'path'
import fs from 'fs'
import { glob } from 'glob'
import { src, dest, watch, series } from 'gulp'
import * as dartSass from 'sass'
import gulpSass from 'gulp-sass'

const sass = gulpSass(dartSass)

import terser from 'gulp-terser'
import sharp from 'sharp'

export function js( done ) {
    src('src/js/app.js')
        .pipe(terser())
        .pipe( dest('build/js') ) 
    done()
}

export function css( done ) {
    src('src/scss/app.scss', {sourcemaps: true})
        .pipe( sass({
            outputStyle: 'compressed'
        }).on('error', sass.logError) )
        .pipe( dest('build/css', {sourcemaps: '.'}) )
    done()
}

// Eliminamos "done" porque usamos async
export async function crop() {
    const inputFolder = 'src/img/gallery/full'
    const outputFolder = 'src/img/gallery/thumb';
    const width = 250;
    const height = 180;

    if (!fs.existsSync(outputFolder)) {
        fs.mkdirSync(outputFolder, { recursive: true })
    }

    const images = fs.readdirSync(inputFolder).filter(file => {
        return /\.(jpg)$/i.test(path.extname(file));
    });

    try {
        // Usamos Promise.all para esperar a que todas las imágenes se procesen
        await Promise.all(images.map(file => {
            const inputFile = path.join(inputFolder, file)
            const outputFile = path.join(outputFolder, file)
            return sharp(inputFile) 
                .resize(width, height, { position: 'centre' })
                .toFile(outputFile)
        }));
    } catch (error) {
        console.log(error)
    }
}

export async function imagenes() {
    const srcDir = './src/img';
    const buildDir = './build/img';
    const images = await glob('./src/img/**/*{jpg,png}');

    // Usamos un for...of para manejar la asincronía correctamente
    for (const file of images) {
        const relativePath = path.relative(srcDir, path.dirname(file));
        const outputSubDir = path.join(buildDir, relativePath);
        await procesarImagenes(file, outputSubDir);
    }
}

async function procesarImagenes(file, outputSubDir) {
    if (!fs.existsSync(outputSubDir)) {
        fs.mkdirSync(outputSubDir, { recursive: true })
    }
    const baseName = path.basename(file, path.extname(file))
    const extName = path.extname(file)
    const outputFile = path.join(outputSubDir, `${baseName}${extName}`)
    const outputFileWebp = path.join(outputSubDir, `${baseName}.webp`)
    const outputFileAvif = path.join(outputSubDir, `${baseName}.avif`)

    const options = { quality: 80 }

    try {
        // Ponemos await para asegurar que cada conversión termine
        await sharp(file).jpeg(options).toFile(outputFile)
        await sharp(file).webp(options).toFile(outputFileWebp)
        await sharp(file).avif().toFile(outputFileAvif)
    } catch (error) {
        console.log(`Error procesando: ${file}`);
    }
}

export function dev() {
    watch('src/scss/**/*.scss', css)
    watch('src/js/**/*.js', js)
    watch('src/img/**/*.{png,jpg}', imagenes)
}

// Exportación por defecto
export default series( crop, js, css, imagenes, dev )
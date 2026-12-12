import { describe, it, expect, afterEach } from 'vitest'
import { fr } from '../src/i18n/fr'
import { en } from '../src/i18n/en'
import { pt } from '../src/i18n/pt'
import { t, translate, setLang, getLang, detectLang, dateLocale, localizeSessionType } from '../src/i18n'
import { computeProgression } from '../src/algo/progression'
import { buildSessionFromType, buildNextSession } from '../src/algo/sessionBuilder'
import { applyRecoveryAdjustment } from '../src/algo/recovery'
import { DEFAULT_SETTINGS } from './helpers'

afterEach(() => setLang('fr'))

describe('dictionnaires', () => {
  it('FR, EN et PT ont exactement les mêmes clés', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort())
    expect(Object.keys(pt).sort()).toEqual(Object.keys(fr).sort())
  })

  it('les valeurs ont le même type (texte ou fonction) et ne sont jamais vides', () => {
    for (const k of Object.keys(fr) as (keyof typeof fr)[]) {
      expect(typeof en[k], k).toBe(typeof fr[k])
      expect(typeof pt[k], k).toBe(typeof fr[k])
      if (typeof fr[k] === 'string') {
        expect((fr[k] as string).length, k).toBeGreaterThan(0)
        expect((en[k] as string).length, k).toBeGreaterThan(0)
        expect((pt[k] as string).length, k).toBeGreaterThan(0)
      }
    }
  })

  it('libellés de phase de rampe définis pour les 4 phases', () => {
    for (const lang of ['fr', 'en', 'pt'] as const) {
      for (let phase = 0; phase < 4; phase++) {
        expect(translate(lang, 'ramp.phaseLabel', { phase })).not.toBe('')
      }
    }
  })
})

describe('détection de la langue', () => {
  it('français si le navigateur est en français', () => {
    expect(detectLang(['fr-FR', 'en-US'])).toBe('fr')
    expect(detectLang(['fr-CA'])).toBe('fr')
  })
  it('anglais si le navigateur est en anglais', () => {
    expect(detectLang(['en-US', 'fr-FR'])).toBe('en')
  })
  it('portugais si le navigateur est en portugais (pt-PT ou pt-BR)', () => {
    expect(detectLang(['pt-PT', 'en-US'])).toBe('pt')
    expect(detectLang(['pt-BR'])).toBe('pt')
    expect(detectLang(['de-DE', 'pt'])).toBe('pt')
  })
  it('ignore les langues non gérées et prend la première FR/EN/PT', () => {
    expect(detectLang(['de-DE', 'fr-FR'])).toBe('fr')
  })
  it('anglais si aucune langue gérée, français sans info', () => {
    expect(detectLang(['de-DE', 'es'])).toBe('en')
    expect(detectLang([])).toBe('fr')
  })
})

describe('t()', () => {
  it('suit la langue courante', () => {
    expect(getLang()).toBe('fr')
    expect(t('today.start')).toBe('→ DÉMARRER LA SÉANCE')
    setLang('en')
    expect(t('today.start')).toBe('→ START SESSION')
  })
  it('interpole les paramètres', () => {
    expect(t('prog.weightUp', { inc: 2.5 })).toBe('+2.5kg (top du range atteint, RPE OK)')
    setLang('en')
    expect(t('stats.sessionsCount', { n: 1 })).toBe('1 session')
    expect(t('stats.sessionsCount', { n: 3 })).toBe('3 sessions')
  })
  it('locale de date', () => {
    expect(dateLocale('fr')).toBe('fr-FR')
    expect(dateLocale('en')).toBe('en-GB')
    expect(dateLocale('pt')).toBe('pt-PT')
  })
})

describe('notes de l\'algo traduites', () => {
  it('progression', () => {
    setLang('en')
    expect(computeProgression(null, '8-12', 3).note).toBe('First time — pick a technical weight')
    const log = { id: 'x', name: 'X', group: 'Chest', weight: 80, reps: [12, 12, 12], rpe: 7, notes: '' }
    expect(computeProgression(log, '8-12', 3).note).toMatch(/^\+2\.5kg \(top of range reached/)
  })

  it('rampe onboarding : en-tête et sets', () => {
    setLang('en')
    const s = buildSessionFromType('FULL_A', [], 'good', false)
    const notes = s.exercises.map(e => e.progressionNote ?? '')
    expect(notes.every(n => n.startsWith('↗ Session 1/12 · Phase 1/4 — lighter volume'))).toBe(true)
    expect(notes.some(n => /2 sets instead of 4/.test(n))).toBe(true)
    expect(notes.join(' ')).not.toMatch(/[éèà]|au lieu de|Séance/)
  })

  it('reprise après pause', () => {
    setLang('en')
    const s = buildSessionFromType('FULL_A', [], 'good', false)
    const out = applyRecoveryAdjustment(s.exercises, 'good', 25)
    expect(out[0].progressionNote).toBe('⚠ Back after 25d — weight -40%')
  })

  it('séance maison : suffixe traduit', () => {
    setLang('en')
    const s = buildNextSession([], { ...DEFAULT_SETTINGS, location: 'home', homeGear: ['dumbbell'] })
    expect(s.type.endsWith(' · Home')).toBe(true)
  })
})

describe('localizeSessionType', () => {
  it('traduit les séances enregistrées dans l\'autre langue', () => {
    setLang('en')
    expect(localizeSessionType('Upper Heavy · Maison')).toBe('Upper Heavy · Home')
    expect(localizeSessionType('Reprise Full Body · Maison')).toBe('Comeback Full Body · Home')
    setLang('fr')
    expect(localizeSessionType('Push Hyper · Home')).toBe('Push Hyper · Maison')
    expect(localizeSessionType('Legs Power')).toBe('Legs Power')
    setLang('pt')
    expect(localizeSessionType('Reprise Full Body · Maison')).toBe('Regresso Full Body · Casa')
    expect(localizeSessionType('Upper Heavy · Home')).toBe('Upper Heavy · Casa')
  })
})

describe('textes des PR check-in / sons / maison', () => {
  it('notes du check-in traduites', async () => {
    const { applyCheckIn } = await import('../src/algo/checkIn')
    const { buildExercises } = await import('../src/algo/exerciseSelector')
    setLang('en')
    const out = applyCheckIn(buildExercises('upper', 'heavy', []), { energy: 'low', minutes: 20 })
    const notes = out.map(e => e.progressionNote ?? '').join(' ')
    expect(notes).toContain('🔋 Low energy')
    expect(notes).toMatch(/⏱ 20 min format · \d+ sets instead of \d+/)
    expect(notes).not.toMatch(/au lieu de|Énergie/)
  })

  it('consignes d\'exos maison traduites, repli sur le texte de la bibliothèque', async () => {
    const { exerciseCue } = await import('../src/i18n')
    expect(exerciseCue('h_archer', 'Reps par côté')).toBe('Reps par côté')
    setLang('en')
    expect(exerciseCue('h_archer', 'Reps par côté')).toBe('Reps per side')
    expect(exerciseCue('inconnu', 'texte')).toBe('texte')
  })
})

describe('portugais', () => {
  it('t() et notes de l\'algo en portugais', () => {
    setLang('pt')
    expect(t('today.start')).toBe('→ INICIAR TREINO')
    expect(computeProgression(null, '8-12', 3).note).toBe('Primeira vez — escolhe uma carga técnica')
    const s = buildSessionFromType('FULL_A', [], 'good', false)
    const notes = s.exercises.map(e => e.progressionNote ?? '')
    expect(notes.every(n => n.startsWith('↗ Treino 1/12 · Fase 1/4 — volume mais leve'))).toBe(true)
  })
})

describe('fiches exercice', () => {
  it('chaque exo de la bibliothèque a sa fiche complète en FR, EN et PT', async () => {
    const { ALL_EXERCISES } = await import('../src/data/library')
    const { exerciseGuide } = await import('../src/i18n')
    for (const lang of ['fr', 'en', 'pt'] as const) {
      setLang(lang)
      for (const e of ALL_EXERCISES) {
        const g = exerciseGuide(e.id)
        expect(g, `${lang} ${e.id}`).not.toBeNull()
        for (const v of Object.values(g!)) expect(v.length, `${lang} ${e.id}`).toBeGreaterThan(3)
      }
    }
    expect(exerciseGuide('inconnu')).toBeNull()
  })
})

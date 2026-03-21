//
//  Models.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import Foundation

struct PregnancyData: Codable, Identifiable {
    var id: UUID = UUID()
    var lastMenstrualPeriod: Date
    var cycleLength: Int // days, typically 28
    var notes: String
    
    init(lastMenstrualPeriod: Date = Date(), cycleLength: Int = 28, notes: String = "") {
        self.lastMenstrualPeriod = lastMenstrualPeriod
        self.cycleLength = cycleLength
        self.notes = notes
    }
    
    var estimatedDueDate: Date {
        Calendar.current.date(byAdding: .day, value: 280, to: lastMenstrualPeriod) ?? Date()
    }
    
    var currentGestationalAge: Int {
        let components = Calendar.current.dateComponents([.day], from: lastMenstrualPeriod, to: Date())
        return components.day ?? 0
    }
    
    var currentWeeks: Int {
        return currentGestationalAge / 7
    }
    
    var currentDays: Int {
        return currentGestationalAge % 7
    }
}

struct FetalDevelopment: Identifiable {
    let id = UUID()
    let week: Int
    let sizeCm: Double
    let weightGrams: Double
    let description: String
    let fruitComparison: String
    
    static let sampleData: [FetalDevelopment] = [
        FetalDevelopment(week: 4, sizeCm: 0.1, weightGrams: 0.5, description: "Эмбрион начинает формироваться", fruitComparison: "Маковое зернышко"),
        FetalDevelopment(week: 8, sizeCm: 1.6, weightGrams: 1.0, description: "Формируются основные органы", fruitComparison: "Малина"),
        FetalDevelopment(week: 12, sizeCm: 5.4, weightGrams: 14.0, description: "Все органы сформированы", fruitComparison: "Лайм"),
        FetalDevelopment(week: 16, sizeCm: 11.6, weightGrams: 100.0, description: "Можно определить пол", fruitComparison: "Авокадо"),
        FetalDevelopment(week: 20, sizeCm: 16.4, weightGrams: 300.0, description: "Первые шевеления", fruitComparison: "Банан"),
        FetalDevelopment(week: 24, sizeCm: 30.0, weightGrams: 600.0, description: "Развиваются легкие", fruitComparison: "Кукуруза"),
        FetalDevelopment(week: 28, sizeCm: 37.6, weightGrams: 1000.0, description: "Глаза начинают открываться", fruitComparison: "Баклажан"),
        FetalDevelopment(week: 32, sizeCm: 42.4, weightGrams: 1700.0, description: "Активный рост", fruitComparison: "Кабачок"),
        FetalDevelopment(week: 36, sizeCm: 47.4, weightGrams: 2600.0, description: "Подготовка к родам", fruitComparison: "Дыня"),
        FetalDevelopment(week: 40, sizeCm: 51.2, weightGrams: 3400.0, description: "Готов к рождению", fruitComparison: "Арбуз")
    ]
}

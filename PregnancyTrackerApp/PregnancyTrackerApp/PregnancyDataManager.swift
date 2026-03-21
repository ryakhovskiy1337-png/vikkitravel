//
//  PregnancyDataManager.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import Foundation
import Combine

class PregnancyDataManager: ObservableObject {
    @Published var pregnancyData: PregnancyData?
    @Published var savedEntries: [PregnancyEntry] = []
    
    private let dataKey = "pregnancyData"
    private let entriesKey = "pregnancyEntries"
    
    init() {
        loadPregnancyData()
        loadEntries()
    }
    
    func savePregnancyData(lastMenstrualPeriod: Date, cycleLength: Int, notes: String) {
        pregnancyData = PregnancyData(
            lastMenstrualPeriod: lastMenstrualPeriod,
            cycleLength: cycleLength,
            notes: notes
        )
        saveToUserDefaults()
    }
    
    func addEntry(weight: Double?, bloodPressure: String?, symptoms: String, note: String) {
        let entry = PregnancyEntry(
            date: Date(),
            gestationalWeeks: pregnancyData?.currentWeeks ?? 0,
            gestationalDays: pregnancyData?.currentDays ?? 0,
            weight: weight,
            bloodPressure: bloodPressure,
            symptoms: symptoms,
            note: note
        )
        savedEntries.insert(entry, at: 0)
        saveEntriesToUserDefaults()
    }
    
    func getCurrentFetalDevelopment() -> FetalDevelopment? {
        guard let weeks = pregnancyData?.currentWeeks else { return nil }
        
        // Найти ближайшую неделю развития
        let development = FetalDevelopment.sampleData.first { $0.week <= weeks }
        return development ?? FetalDevelopment.sampleData.first
    }
    
    private func saveToUserDefaults() {
        if let encoded = try? JSONEncoder().encode(pregnancyData) {
            UserDefaults.standard.set(encoded, forKey: dataKey)
        }
    }
    
    private func loadPregnancyData() {
        if let data = UserDefaults.standard.data(forKey: dataKey),
           let decoded = try? JSONDecoder().decode(PregnancyData?.self, from: data) {
            pregnancyData = decoded
        }
    }
    
    private func saveEntriesToUserDefaults() {
        if let encoded = try? JSONEncoder().encode(savedEntries) {
            UserDefaults.standard.set(encoded, forKey: entriesKey)
        }
    }
    
    private func loadEntries() {
        if let data = UserDefaults.standard.data(forKey: entriesKey),
           let decoded = try? JSONDecoder().decode([PregnancyEntry].self, from: data) {
            savedEntries = decoded
        }
    }
    
    func clearAllData() {
        pregnancyData = nil
        savedEntries = []
        UserDefaults.standard.removeObject(forKey: dataKey)
        UserDefaults.standard.removeObject(forKey: entriesKey)
    }
}

struct PregnancyEntry: Codable, Identifiable {
    let id: UUID = UUID()
    let date: Date
    let gestationalWeeks: Int
    let gestationalDays: Int
    let weight: Double?
    let bloodPressure: String?
    let symptoms: String
    let note: String
}

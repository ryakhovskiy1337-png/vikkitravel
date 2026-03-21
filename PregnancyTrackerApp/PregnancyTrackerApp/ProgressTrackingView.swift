//
//  ProgressTrackingView.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import SwiftUI

struct ProgressTrackingView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @State private var showingAddEntry = false
    
    var body: some View {
        NavigationView {
            Group {
                if pregnancyData.savedEntries.isEmpty {
                    EmptyProgressView()
                } else {
                    EntriesListView()
                }
            }
            .navigationTitle("Записи")
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(action: { showingAddEntry = true }) {
                        Image(systemName: "plus.circle.fill")
                            .font(.title2)
                    }
                }
            }
            .sheet(isPresented: $showingAddEntry) {
                PregnancyInputView()
                    .environmentObject(pregnancyData)
            }
        }
    }
}

struct EmptyProgressView: View {
    var body: some View {
        VStack(spacing: 20) {
            Image(systemName: "doc.text.fill")
                .font(.system(size: 60))
                .foregroundColor(.gray)
            
            Text("Нет записей")
                .font(.title2)
                .fontWeight(.bold)
            
            Text("Добавьте первую запись о своем самочувствии")
                .multilineTextAlignment(.center)
                .foregroundColor(.gray)
                .padding(.horizontal)
        }
        .padding()
    }
}

struct EntriesListView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @State private var selectedEntry: PregnancyEntry?
    
    var body: some View {
        List {
            ForEach(pregnancyData.savedEntries) { entry in
                EntryRowView(entry: entry)
                    .onTapGesture {
                        selectedEntry = entry
                    }
            }
            .onDelete(perform: deleteEntries)
        }
        .sheet(item: $selectedEntry) { entry in
            EntryDetailView(entry: entry)
        }
    }
    
    func deleteEntries(at offsets: IndexSet) {
        pregnancyData.savedEntries.remove(atOffsets: offsets)
        saveEntries()
    }
    
    func saveEntries() {
        if let encoded = try? JSONEncoder().encode(pregnancyData.savedEntries) {
            UserDefaults.standard.set(encoded, forKey: "pregnancyEntries")
        }
    }
}

struct EntryRowView: View {
    let entry: PregnancyEntry
    
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Неделя \(entry.gestationalWeeks + 1)")
                    .font(.headline)
                    .foregroundColor(.pink)
                
                Spacer()
                
                Text(entry.date, style: .date)
                    .font(.caption)
                    .foregroundColor(.gray)
            }
            
            if let weight = entry.weight {
                Label("\(weight, specifier: "%.1f") кг", systemImage: "scalemass.fill")
                    .font(.subheadline)
            }
            
            if let bp = entry.bloodPressure {
                Label(bp, systemImage: "heart.text.square.fill")
                    .font(.subheadline)
            }
            
            if !entry.symptoms.isEmpty {
                Text(entry.symptoms)
                    .font(.subheadline)
                    .foregroundColor(.orange)
                    .lineLimit(2)
            }
        }
        .padding(.vertical, 4)
    }
}

struct EntryDetailView: View {
    let entry: PregnancyEntry
    @Environment(\.dismiss) var dismiss
    
    var body: some View {
        NavigationView {
            Form {
                Section(header: Text("Дата и срок")) {
                    HStack {
                        Image(systemName: "calendar")
                        Text(entry.date, style: .date)
                    }
                    
                    HStack {
                        Image(systemName: "clock.fill")
                        Text("Неделя \(entry.gestationalWeeks + 1), \(entry.gestationalDays) дней")
                    }
                }
                
                Section(header: Text("Физические показатели")) {
                    if let weight = entry.weight {
                        HStack {
                            Image(systemName: "scalemass.fill")
                            Text("Вес: \(weight, specifier: "%.1f") кг")
                        }
                    } else {
                        Text("Вес не указан")
                            .foregroundColor(.gray)
                    }
                    
                    if let bp = entry.bloodPressure {
                        HStack {
                            Image(systemName: "heart.text.square.fill")
                            Text("Давление: \(bp)")
                        }
                    } else {
                        Text("Давление не указано")
                            .foregroundColor(.gray)
                    }
                }
                
                Section(header: Text("Самочувствие")) {
                    if !entry.symptoms.isEmpty {
                        VStack(alignment: .leading) {
                            Text("Симптомы:")
                                .font(.headline)
                            Text(entry.symptoms)
                        }
                    }
                    
                    if !entry.note.isEmpty {
                        VStack(alignment: .leading) {
                            Text("Заметки:")
                                .font(.headline)
                            Text(entry.note)
                        }
                    }
                }
            }
            .navigationTitle("Запись")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Готово") {
                        dismiss()
                    }
                }
            }
        }
    }
}

#Preview {
    ProgressTrackingView()
        .environmentObject(PregnancyDataManager())
}

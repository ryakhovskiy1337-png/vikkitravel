//
//  PregnancyInputView.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import SwiftUI

struct PregnancyInputView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @Environment(\.dismiss) var dismiss
    
    @State private var lastMenstrualPeriod = Date()
    @State private var cycleLength = 28
    @State private var notes = ""
    
    // Для записи прогресса
    @State private var weight: String = ""
    @State private var bloodPressure: String = ""
    @State private var symptoms: String = ""
    @State private var note: String = ""
    
    @State private var selectedTab = 0
    @State private var showingSuccessAlert = false
    
    var body: some View {
        NavigationView {
            VStack {
                Picker("Выберите раздел", selection: $selectedTab) {
                    Text("Данные беременности").tag(0)
                    Text("Запись прогресса").tag(1)
                }
                .pickerStyle(SegmentedPickerStyle())
                .padding()
                
                TabView(selection: $selectedTab) {
                    PregnancyDataInputForm(
                        lastMenstrualPeriod: $lastMenstrualPeriod,
                        cycleLength: $cycleLength,
                        notes: $notes
                    )
                    .tag(0)
                    
                    ProgressEntryForm(
                        weight: $weight,
                        bloodPressure: $bloodPressure,
                        symptoms: $symptoms,
                        note: $note
                    )
                    .tag(1)
                }
                .tabViewStyle(PageTabViewStyle(indexDisplayMode: .never))
                
                Spacer()
                
                Button(action: saveData) {
                    Text(selectedTab == 0 ? "Сохранить данные" : "Добавить запись")
                        .font(.headline)
                        .foregroundColor(.white)
                        .frame(maxWidth: .infinity)
                        .padding()
                        .background(selectedTab == 0 ? Color.pink : Color.blue)
                        .cornerRadius(10)
                }
                .padding()
                .disabled(!isFormValid)
                .opacity(isFormValid ? 1.0 : 0.6)
            }
            .navigationTitle(selectedTab == 0 ? "Ввод данных" : "Новая запись")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button("Готово") {
                        dismiss()
                    }
                }
            }
            .alert("Успешно!", isPresented: $showingSuccessAlert) {
                Button("OK") {
                    dismiss()
                }
            } message: {
                Text(selectedTab == 0 ? "Данные о беременности сохранены" : "Запись добавлена")
            }
        }
    }
    
    func saveData() {
        if selectedTab == 0 {
            pregnancyData.savePregnancyData(
                lastMenstrualPeriod: lastMenstrualPeriod,
                cycleLength: cycleLength,
                notes: notes
            )
        } else {
            let weightValue = Double(weight) ?? nil
            pregnancyData.addEntry(
                weight: weightValue,
                bloodPressure: bloodPressure.isEmpty ? nil : bloodPressure,
                symptoms: symptoms,
                note: note
            )
        }
        showingSuccessAlert = true
    }
    
    var isFormValid: Bool {
        if selectedTab == 0 {
            return true
        } else {
            return !symptoms.isEmpty || !note.isEmpty
        }
    }
}

struct PregnancyDataInputForm: View {
    @Binding var lastMenstrualPeriod: Date
    @Binding var cycleLength: Int
    @Binding var notes: String
    
    var body: some View {
        Form {
            Section(header: Text("Основная информация")) {
                DatePicker(
                    "Дата последней менструации",
                    selection: $lastMenstrualPeriod,
                    in: ...Date(),
                    displayedComponents: .date
                )
                
                Stepper("Длина цикла: \(cycleLength) дней", value: $cycleLength, in: 21...35)
            }
            
            Section(header: Text("Заметки")) {
                TextEditor(text: $notes)
                    .frame(minHeight: 100)
            }
            
            Section(header: Text("Информация")) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("📅 Предполагаемая дата родов будет рассчитана автоматически")
                    Text("📊 Срок беременности определяется от даты последней менструации")
                    Text("👶 Развитие плода отслеживается по неделям")
                }
                .font(.caption)
                .foregroundColor(.blue)
            }
        }
    }
}

struct ProgressEntryForm: View {
    @Binding var weight: String
    @Binding var bloodPressure: String
    @Binding var symptoms: String
    @Binding var note: String
    
    var body: some View {
        Form {
            Section(header: Text("Физические показатели")) {
                HStack {
                    Image(systemName: "scalemass.fill")
                    TextField("Вес (кг)", text: $weight)
                        .keyboardType(.decimalPad)
                }
                
                HStack {
                    Image(systemName: "heart.text.square.fill")
                    TextField("Давление (например, 120/80)", text: $bloodPressure)
                        .keyboardType(.numbersAndPunctuation)
                }
            }
            
            Section(header: Text("Самочувствие")) {
                TextField("Симптомы (через запятую)", text: $symptoms)
                
                TextEditor(text: $note)
                    .frame(minHeight: 100)
            }
            
            Section(header: Text("Подсказки")) {
                VStack(alignment: .leading, spacing: 8) {
                    Text("💡 Записывайте свои ощущения регулярно")
                    Text("💡 Отмечайте важные изменения")
                    Text("💡 Делитесь записями с врачом")
                }
                .font(.caption)
                .foregroundColor(.orange)
            }
        }
    }
}

#Preview {
    PregnancyInputView()
        .environmentObject(PregnancyDataManager())
}

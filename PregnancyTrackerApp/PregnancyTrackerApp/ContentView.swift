//
//  ContentView.swift
//  PregnancyTrackerApp
//
//  Created on 2024.
//

import SwiftUI

struct ContentView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @State private var showingInputView = false
    
    var body: some View {
        NavigationView {
            Group {
                if pregnancyData.pregnancyData != nil {
                    MainDashboardView()
                } else {
                    WelcomeView()
                }
            }
            .navigationTitle("Трекер Беременности")
            .toolbar {
                ToolbarItem(placement: .navigationBarTrailing) {
                    Button(action: { showingInputView = true }) {
                        Image(systemName: "plus.circle.fill")
                            .font(.title2)
                    }
                }
                
                ToolbarItem(placement: .navigationBarLeading) {
                    if pregnancyData.pregnancyData != nil {
                        EditButton()
                    }
                }
            }
            .sheet(isPresented: $showingInputView) {
                PregnancyInputView()
            }
        }
    }
}

struct WelcomeView: View {
    var body: some View {
        VStack(spacing: 30) {
            Image(systemName: "heart.fill")
                .font(.system(size: 80))
                .foregroundColor(.pink)
            
            Text("Добро пожаловать!")
                .font(.largeTitle)
                .fontWeight(.bold)
            
            Text("Введите данные о вашей беременности, чтобы отслеживать рост и развитие плода")
                .multilineTextAlignment(.center)
                .padding(.horizontal)
                .foregroundColor(.gray)
            
            Text("Нажмите + чтобы начать")
                .font(.headline)
                .foregroundColor(.blue)
        }
        .padding()
    }
}

struct MainDashboardView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    @State private var selectedTab = 0
    
    var body: some View {
        TabView(selection: $selectedTab) {
            DashboardTabView()
                .tabItem {
                    Image(systemName: "chart.bar.fill")
                    Text("Обзор")
                }
                .tag(0)
            
            ProgressTrackingView()
                .tabItem {
                    Image(systemName: "list.bullet.rectangle.fill")
                    Text("Записи")
                }
                .tag(1)
            
            FetalDevelopmentView()
                .tabItem {
                    Image(systemName: "baby.carriage.fill")
                    Text("Развитие")
                }
                .tag(2)
        }
    }
}

struct DashboardTabView: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    
    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                // Срок беременности
                PregnancyProgressCard()
                
                // Текущее развитие плода
                CurrentDevelopmentCard()
                
                // Предстоящие события
                UpcomingEventsCard()
            }
            .padding()
        }
    }
}

struct PregnancyProgressCard: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    
    var weeks: Int {
        pregnancyData.pregnancyData?.currentWeeks ?? 0
    }
    
    var days: Int {
        pregnancyData.pregnancyData?.currentDays ?? 0
    }
    
    var totalWeeks: Int {
        40
    }
    
    var progress: Double {
        Double(weeks) / Double(totalWeeks)
    }
    
    var body: some View {
        VStack(alignment: .leading, spacing: 15) {
            HStack {
                Image(systemName: "calendar")
                    .foregroundColor(.pink)
                Text("Срок беременности")
                    .font(.headline)
            }
            
            HStack {
                Text("\(weeks)")
                    .font(.system(size: 60, weight: .bold, design: .rounded))
                    .foregroundColor(.pink)
                Text("недель")
                    .font(.title2)
                    .foregroundColor(.gray)
                
                Spacer()
                
                VStack(alignment: .trailing) {
                    Text("\(days)")
                        .font(.title2)
                        .fontWeight(.bold)
                    Text("дней")
                        .font(.caption)
                        .foregroundColor(.gray)
                }
            }
            
            ProgressView(value: progress)
                .progressViewStyle(LinearProgressViewStyle(tint: .pink))
                .scaleEffect(x: 1, y: 2, anchor: .center)
            
            HStack {
                Text("0 недель")
                    .font(.caption)
                    .foregroundColor(.gray)
                Spacer()
                Text("40 недель")
                    .font(.caption)
                    .foregroundColor(.gray)
            }
        }
        .padding()
        .background(Color.white)
        .cornerRadius(15)
        .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 2)
    }
}

struct CurrentDevelopmentCard: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    
    var development: FetalDevelopment? {
        pregnancyData.getCurrentFetalDevelopment()
    }
    
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: "sparkles")
                    .foregroundColor(.orange)
                Text("Текущее развитие")
                    .font(.headline)
            }
            
            if let dev = development {
                HStack {
                    Image(systemName: "ruler.fill")
                        .foregroundColor(.blue)
                    Text("\(dev.sizeCm, specifier: "%.1f") см")
                        .font(.subheadline)
                    
                    Spacer()
                    
                    Image(systemName: "scalemass.fill")
                        .foregroundColor(.green)
                    Text("\(dev.weightGrams, specifier: "%.0f") г")
                        .font(.subheadline)
                }
                
                Text(dev.description)
                    .font(.body)
                    .padding(.vertical, 8)
                
                HStack {
                    Image(systemName: "leaf.fill")
                        .foregroundColor(.green)
                    Text("Размер с: \(dev.fruitComparison)")
                        .font(.subheadline)
                        .fontWeight(.medium)
                }
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.white)
        .cornerRadius(15)
        .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 2)
    }
}

struct UpcomingEventsCard: View {
    @EnvironmentObject var pregnancyData: PregnancyDataManager
    
    var dueDate: Date? {
        pregnancyData.pregnancyData?.estimatedDueDate
    }
    
    var daysUntilDue: Int? {
        guard let due = dueDate else { return nil }
        let components = Calendar.current.dateComponents([.day], from: Date(), to: due)
        return components.day
    }
    
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Image(systemName: "flag.fill")
                    .foregroundColor(.red)
                Text("Предполагаемая дата родов")
                    .font(.headline)
            }
            
            if let due = dueDate {
                Text(due, style: .date)
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.primary)
                
                if let days = daysUntilDue {
                    Text("Осталось дней: \(days)")
                        .font(.headline)
                        .foregroundColor(.orange)
                }
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.white)
        .cornerRadius(15)
        .shadow(color: Color.black.opacity(0.1), radius: 5, x: 0, y: 2)
    }
}

#Preview {
    ContentView()
        .environmentObject(PregnancyDataManager())
}

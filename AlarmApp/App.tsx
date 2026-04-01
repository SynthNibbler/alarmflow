//bring in React library, two functions useState and useEffect
import React, { useState, useEffect } from 'react';

//bring in UI components from React Native
import {
  View,             //container for layout
  Text,
  Button,
  FlatList,
  TouchableOpacity, //makes tappable and dims on interact for feedback
  Switch,
  StyleSheet,       //for defining styles in structured way
  Alert,            //for native popups
  Platform,         //checks for OS logic
} from 'react-native';

//component from library for date and time picker in UI
import DateTimePicker from '@react-native-community/datetimepicker';

//interface definition for the alarm batch that is set
interface AlarmSet {
  id: string;            //unique identifier for each alarm batch
  start: string;           
  end: string;
  interval: number;        // minutes
  count: number;           // num of alarms
  active: boolean;
}

//declares "main" React component and exports as the default export of file, no braces needed
export default function App() {
  const [alarms, setAlarms] = useState<AlarmSet[]>([]); //state: alarms as array of alarm batches, setAlarms is funct to update state
  const [startTime, setStartTime] = useState<Date>(new Date()); //state: startTime, setStartTime is funct to update state, uses Date obj

  //state: endTime, setEndTime is funct to update state, uses Date obj
  const [endTime, setEndTime] = useState<Date>(() => {
    const d = new Date();   //new date obj set to right now
    d.setHours(d.getHours() + 1); //end time obj set to one hour from now

    /*technical debt: --may not be a good idea
    * might want to copy startTime obj to new obj and add
    * the hour for endtime obj so they are derived together, but as separate obj
    * still with just one 'right now' grab for start time obj
    */

    return d;
  });



  const [intervalMinutes, setIntervalMinutes] = useState<number>(10); //state: interval, setInterval is funct to update state starts at 10 min
  const [showStartPicker, setShowStartPicker] = useState<boolean>(false); //state: showStartPicker, setShowStartPicker is funct to update state
  const [showEndPicker, setShowEndPicker] = useState<boolean>(false); //state: showEndPicker, setShowEndPicker is funct to update state
  const [showIntervalPicker, setShowIntervalPicker] = useState<boolean>(false);//state: showIntervalPicker, setShowIntervalPicker is funct to update state


    //Ref obj from react, does not re-render when other actions cause
    //re-render of App(), i.e. guards against overlapping alarms
    const lastFiredRef = React.useRef<Record<string, string>>({});

  // check every second
  useEffect(() => {
    const interval = setInterval(() => { //JS timer function, recalls at end of timer
      const now = new Date(); //new date obj set to right now, every tie interval ticks

      //convert now obj to toLocaleTimeString with no seconds
      const nowStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    //loop through each alarm batch
     for(const set of alarms){      //set == each alarm batch currently being checked in array
         if(!set.active) continue; //ignore switched off batches

         //fire only once per minute when seconds === 0, to avoid overlapping alarms
         if(now.getSeconds() !== 0) continue; //skip when seconds not 0

         if(nowStr === set.end){ //nowStr formated HH:MM is equal to end time string for alarm batch

             //checks the date so that alarm can fire each day
             const minuteKey = `${now.toDateString()} ${now.getHours()}:${now.getMinutes()}`;

             //checks guards against overlapping alarms and re-firing within the same minute
             if (lastFiredRef.current[set.id] !== minuteKey) { //NOTE: minutes not zero padded here, okay as is
                 lastFiredRef.current[set.id] = minuteKey;     //create key using exact time and date for guards
                   Alert.alert("Alarm!!!!", `Alarm set ended at ${set.end}`);

                //option to turn off batch after endtime rings
                //setAlarms(prev => prev.map(a => (a.id === set.id ? { ...a, active: false } : a)) );
            }
        }
     }
 /* Critical Technical debt: JS timer will be unreliable as alarm.
 * This time can cause drift or even a missed timer depending on OS behavior
 * essentially leads to inconsistent firing or even a potential missed fire.
 * OS level timer is possible fix.
  */

    }, 1000); //sets interval delay to 1000 ms


    return () => clearInterval(interval);
  },[alarms]);

  const CreateIntervalAlarms = () => {
    let current = new Date(startTime);
    const end = new Date(endTime);
    const intervalMs = intervalMinutes * 60 * 1000;
    let count = 0;

    while (current <= end) {
      count++;
      current = new Date(current.getTime() + intervalMs);
    }

    // {/*set alarm*/} //should not be in CreateIntervalAlarms
    const newAlarmSet: AlarmSet = {
      id: Date.now().toString(),
      start: startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      end: endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      interval: intervalMinutes,
      count,
      active: true,
    };

    setAlarms((prev) => [...prev, newAlarmSet]);
    Alert.alert('Alarms Created!', `${count} alarms would be scheduled!`);
  };

  const toggleAlarmSet = (id: string) => {
    setAlarms((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a))
    );
  };

/*
  const deleteAlarmSet = (id: string) => {
    setAlarms((prev) => prev.filter((a) => a.id !== id));
    Alert.alert('Deleted', 'Alarm set removed (simulation)');
  };
*/

const confirmDeleteAlarmSet = (id: string) => {
    Alert.alert(
        "Delete alarm set?",
        "This will remove entire batch.",
        [
            {
                text: "Cancel", style: "cancel"},
            {
                text: "Delete",
                style: "destructive",
                onPress: () => {
                  setAlarms(prev => prev.filter(a => a.id !== id));
                  Alert.alert("Deleted", "Alarm set removed.")
                },
            },
        ],
        {cancelable: true}
      );

    };

  const intervalOptions = [1, 2, 3, 5, 10, 15, 20, 30];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Alarm Flow</Text>

      {/* Alarms List */}
      <FlatList
        data={alarms}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.alarmItem}
            //onLongPress={() => confirmDeleteAlarmSet(item.id)}
          >
            <Switch
              value={item.active}
              onValueChange={() => toggleAlarmSet(item.id)}
            />
            {/* summarized alarm text */}
            <Text style={styles.alarmText}>
              Start Time: {item.start} {'\n'}
               End Time: {item.end} {'\n'}
               Interval: {item.interval} min 
            </Text>
            <TouchableOpacity //nested TouchableOpacity could conflict with onPress
            onPress={() => confirmDeleteAlarmSet(item.id)}
            style={styles.deleteButton}
            >
            <Text style={styles.deleteButtonText}>Delete</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>No alarms yet</Text>}
      />

      {/*Start time picker*/}
      <View style={styles.summary}>
        <Text style={styles.summaryLabel}>Start Time</Text>
        <Text style={styles.timeText}>
          {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
        <TouchableOpacity onPress={() => setShowStartPicker(true)}>
          <Text style={styles.clickable}>Change Start</Text>
        </TouchableOpacity>
        {/* end time picker */}
        <Text style={styles.summaryLabel}>End Time</Text>
        <Text style={styles.timeText}>
          {endTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
        <TouchableOpacity onPress={() => setShowEndPicker(true)}>
          <Text style={styles.clickable}>Change End</Text>
        </TouchableOpacity>
        {/* interval picker */}
        <Text style={styles.summaryLabel}>Interval</Text>
        <Text style={styles.timeText}>Every {intervalMinutes} minutes</Text>
        <TouchableOpacity onPress={() => setShowIntervalPicker(true)}>
          <Text style={styles.clickable}>Change Interval</Text>
        </TouchableOpacity>
      </View>

      <Button
        title="Create Alarm Set"
        onPress={CreateIntervalAlarms}
        color="#4CAF50"
      />

      {/* Time Pickers */}
      {showStartPicker && (
        <DateTimePicker
          value={startTime}
          mode="time"
          is24Hour={false}
          onChange={(event, selectedDate) => {
            setShowStartPicker(Platform.OS === 'ios');
            if (selectedDate) setStartTime(selectedDate);
          }}
        />
      )}

      {showEndPicker && (
        <DateTimePicker
          value={endTime}
          mode="time"
          is24Hour={false}
          onChange={(event, selectedDate) => {
            setShowEndPicker(Platform.OS === 'ios');
            if (selectedDate) setEndTime(selectedDate);
          }}
        />
      )}

      {showIntervalPicker && (
        <View style={styles.intervalPicker}>
          {intervalOptions.map((min) => (
            <TouchableOpacity
              key={min}
              style={styles.intervalOption}
              onPress={() => {
                setIntervalMinutes(min);
                setShowIntervalPicker(false);
              }}
            >
              <Text style={{ fontSize: 18 }}>{min} minutes</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={{ marginTop: 16 }}
            onPress={() => setShowIntervalPicker(false)}
          >
            <Text style={{ color: 'red', textAlign: 'center' }}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', marginVertical: 20, textAlign: 'center' },
  alarmItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderBottomWidth: 1,
    borderColor: '#ddd',
  },
  alarmText: { marginLeft: 12, fontSize: 16, flex: 1 },

    //delete button for each alarm batch/set
    deleteButton: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 6,
      borderWidth: 1,
      borderColor: '#fff', //white border
      backgroundColor: '#d32f2f', //red fill
    },
    deleteButtonText: {
      fontWeight: '600',
      color: '#fff',
    },

  emptyText: { textAlign: 'center', marginTop: 40, color: '#888', fontSize: 16 },
  summary: {
    marginVertical: 24,
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  summaryLabel: { fontWeight: 'bold', marginTop: 12, marginBottom: 4 },
  timeText: { fontSize: 18 },
  clickable: { color: '#2196F3', marginVertical: 4, fontWeight: '500' },
  intervalPicker: {
    marginTop: 20,
    padding: 20,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
  },
  intervalOption: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    alignItems: 'center',
  },
});
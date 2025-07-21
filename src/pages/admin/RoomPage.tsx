import React, { useEffect, useState } from 'react';
import { roomsApi } from '../../lib/api/rooms';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { Button } from '../../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { toast } from 'sonner';
import { Plus, Edit, Trash, Image as ImageIcon, CheckCircle, XCircle, Loader2 } from 'lucide-react';

function RoomImageGallery({ images, onDelete }) {
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {images.map((url, idx) => (
        <div key={idx} className="relative group">
          <img src={url} alt="Room" className="w-28 h-20 object-cover rounded shadow" />
          {onDelete && (
            <button
              className="absolute top-1 right-1 bg-white/80 rounded-full p-1 text-red-500 hover:bg-white"
              onClick={() => onDelete(url)}
              title="Delete image"
            >
              <Trash className="h-4 w-4" />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

export default function RoomPage() {
  const [rooms, setRooms] = useState([]);
  const [roomTypes, setRoomTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addEditDialogOpen, setAddEditDialogOpen] = useState(false);
  const [addEditTypeDialogOpen, setAddEditTypeDialogOpen] = useState(false);
  const [currentRoom, setCurrentRoom] = useState(null);
  const [currentType, setCurrentType] = useState(null);
  const [form, setForm] = useState({ roomNumber: '', typeId: '', status: 'AVAILABLE', images: [], checklist: {} });
  const [typeForm, setTypeForm] = useState({ name: '', description: '' });
  const [detailsDialogOpen, setDetailsDialogOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [checklistItems, setChecklistItems] = useState([]);
  const [checklistDialogOpen, setChecklistDialogOpen] = useState(false);
  const [newChecklistLabel, setNewChecklistLabel] = useState('');
  const [newChecklistDesc, setNewChecklistDesc] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [roomsData, typesData, checklistData] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        roomsApi.getChecklistItems(),
      ]);
      setRooms(roomsData);
      setRoomTypes(typesData);
      setChecklistItems(checklistData);
    } catch (err) {
      toast.error('Failed to load rooms or types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Room Type CRUD
  const handleAddEditType = async () => {
    try {
      if (currentType) {
        // No edit for type in backend, so just delete and re-add
        await roomsApi.deleteRoomType(currentType.id);
        await roomsApi.createRoomType(typeForm);
        toast.success('Room type updated');
      } else {
        await roomsApi.createRoomType(typeForm);
        toast.success('Room type created');
      }
      setAddEditTypeDialogOpen(false);
      setTypeForm({ name: '', description: '' });
      setCurrentType(null);
      fetchData();
    } catch {
      toast.error('Failed to save room type');
    }
  };
  const handleDeleteType = async (id: number) => {
    try {
      await roomsApi.deleteRoomType(id);
      toast.success('Room type deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete room type');
    }
  };

  // Room CRUD (add images and checklist)
  const handleAddEditRoom = async () => {
    try {
      if (currentRoom) {
        await roomsApi.updateRoom(currentRoom.id, form);
        toast.success('Room updated');
      } else {
        await roomsApi.createRoom(form);
        toast.success('Room created');
      }
      setAddEditDialogOpen(false);
      setForm({ roomNumber: '', typeId: '', status: 'AVAILABLE', images: [], checklist: {} });
      setCurrentRoom(null);
      fetchData();
    } catch {
      toast.error('Failed to save room');
    }
  };
  const handleDeleteRoom = async (id: number) => {
    try {
      await roomsApi.deleteRoom(id);
      toast.success('Room deleted');
      fetchData();
    } catch {
      toast.error('Failed to delete room');
    }
  };

  // Room image upload
  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of files) {
        const reader = new FileReader();
        await new Promise((resolve, reject) => {
          reader.onload = async (ev) => {
            try {
              const base64 = ev.target.result;
              console.log('Uploading image event:', file, base64);
              const response = await roomsApi.uploadRoomImage(base64);
              console.log('Image upload response:', response);
              const url = response.url || response;
              uploaded.push(url);
              resolve();
            } catch (err) {
              console.error('Image upload error:', err);
              reject(err);
            }
          };
          reader.onerror = (err) => {
            console.error('FileReader error:', err);
            reject(err);
          };
          reader.readAsDataURL(file);
        });
      }
      setForm(f => ({ ...f, images: [...(f.images || []), ...uploaded] }));
      toast.success('Images uploaded');
    } catch (err) {
      toast.error('Failed to upload images');
      console.error('Failed to upload images:', err);
    } finally {
      setUploading(false);
    }
  };
  const handleDeleteImage = (url) => {
    setForm(f => ({ ...f, images: (f.images || []).filter(img => img !== url) }));
  };

  // Checklist item CRUD
  const handleAddChecklistItem = async () => {
    if (!newChecklistLabel.trim()) return;
    try {
      await roomsApi.createChecklistItem({ label: newChecklistLabel, description: newChecklistDesc });
      setNewChecklistLabel('');
      setNewChecklistDesc('');
      fetchData();
      toast.success('Checklist item added');
    } catch {
      toast.error('Failed to add checklist item');
    }
  };
  const handleDeleteChecklistItem = async (id) => {
    try {
      await roomsApi.deleteChecklistItem(id);
      fetchData();
      toast.success('Checklist item deleted');
    } catch {
      toast.error('Failed to delete checklist item');
    }
  };

  // Room checklist toggle
  const handleToggleChecklist = async (room, key) => {
    const updated = { ...room.checklist, [key]: !room.checklist?.[key] };
    await roomsApi.updateRoomChecklist(room.id, updated);
    fetchData();
  };

  // Room details modal open
  const openRoomDetails = (room) => {
    setSelectedRoom(room);
    setDetailsDialogOpen(true);
  };

  // Room details modal image delete
  const handleDeleteRoomImage = async (room, url) => {
    const updatedImages = (room.images || []).filter(img => img !== url);
    await roomsApi.updateRoomImages(room.id, updatedImages);
    fetchData();
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-8 p-4">
        <h2 className="text-2xl font-bold mb-4">Room Management</h2>
        {/* Room Types Section */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold">Room Types</h3>
            <Button onClick={() => { setAddEditTypeDialogOpen(true); setCurrentType(null); setTypeForm({ name: '', description: '' }); }} className="flex items-center gap-2"><Plus className="h-4 w-4" />Add Room Type</Button>
          </div>
          {roomTypes.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 italic">No room types yet. Add your first room type!</div>
          ) : (
            <ul className="mb-4 flex flex-wrap gap-2">
              {roomTypes.map((type) => (
                <li key={type.id} className="flex items-center gap-2 bg-gray-100 rounded px-3 py-1 shadow-sm hover:shadow-md transition-shadow">
                  <span className="font-medium">{type.name}</span> {type.description && <span className="text-xs text-gray-500 ml-1">({type.description})</span>}
                  <Button size="sm" variant="outline" onClick={() => { setCurrentType(type); setTypeForm(type); setAddEditTypeDialogOpen(true); }}><Edit className="h-4 w-4" /></Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteType(type.id)}><Trash className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Checklist Management Section */}
        <div className="bg-white rounded-lg shadow p-4 mb-6">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-lg font-semibold">Room Checklist Items</h3>
            <Button onClick={() => setChecklistDialogOpen(true)} className="flex items-center gap-2"><Plus className="h-4 w-4" />Manage Checklist</Button>
          </div>
          {checklistItems.length === 0 ? (
            <div className="text-center text-muted-foreground py-8 italic">No checklist items yet. Add your first checklist item!</div>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {checklistItems.map(item => (
                <li key={item.id} className="bg-gray-100 rounded px-3 py-1 flex items-center gap-2 shadow-sm">
                  <span className="font-medium">{item.label}</span>
                  {item.description && <span className="text-xs text-gray-500 ml-1">({item.description})</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* Rooms Grid */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Rooms</h3>
          <Button onClick={() => { setAddEditDialogOpen(true); setCurrentRoom(null); setForm({ roomNumber: '', typeId: '', status: 'AVAILABLE', images: [], checklist: {} }); }} className="flex items-center gap-2 bg-primary text-white hover:bg-primary/90"><Plus className="h-4 w-4" />Add Room</Button>
        </div>
        {rooms.length === 0 ? (
          <div className="text-center text-muted-foreground py-8 italic">No rooms yet. Add your first room!</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {rooms.map((room) => (
              <div key={room.id} className="bg-white rounded-lg shadow p-4 flex flex-col hover:shadow-lg transition-shadow group border border-gray-100">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg font-bold">Room {room.roomNumber}</span>
                  <span className="text-sm text-gray-500">{room.type?.name}</span>
                  <span className={`ml-auto px-2 py-0.5 rounded text-xs font-semibold ${room.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' : room.status === 'OCCUPIED' ? 'bg-pink-100 text-pink-700' : 'bg-yellow-100 text-yellow-700'}`}>{room.status}</span>
                </div>
                <RoomImageGallery images={room.images || []} />
                <div className="flex gap-2 mt-2">
                  <Button size="sm" variant="outline" onClick={() => { setCurrentRoom(room); setForm({ roomNumber: room.roomNumber, typeId: room.typeId, status: room.status, images: room.images || [], checklist: room.checklist || {} }); setAddEditDialogOpen(true); }} className="flex items-center gap-1"><Edit className="h-4 w-4" />Edit</Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteRoom(room.id)} className="flex items-center gap-1"><Trash className="h-4 w-4" />Delete</Button>
                  <Button size="sm" onClick={() => openRoomDetails(room)} className="flex items-center gap-1 bg-gray-900 text-white hover:bg-gray-700"><ImageIcon className="h-4 w-4" />Details</Button>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {checklistItems.map(item => (
                    <span key={item.id} className={`px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1 ${room.checklist?.[item.label] ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'} group-hover:scale-105 transition-transform`}>
                      {item.label}{room.checklist?.[item.label] && <CheckCircle className="inline h-3 w-3 ml-1" />}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      {/* Room Type Dialog */}
      <Dialog open={addEditTypeDialogOpen} onOpenChange={setAddEditTypeDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{currentType ? 'Edit Room Type' : 'Add Room Type'}</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2">
            <Input placeholder="Name" value={typeForm.name} onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))} />
            <Input placeholder="Description" value={typeForm.description} onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))} />
          </div>
          <DialogFooter>
            <Button onClick={() => setAddEditTypeDialogOpen(false)} variant="outline">Cancel</Button>
            <Button onClick={handleAddEditType}>{currentType ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Room Dialog */}
      <Dialog open={addEditDialogOpen} onOpenChange={setAddEditDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{currentRoom ? 'Edit Room' : 'Add Room'}</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2">
            <Input placeholder="Room Number" value={form.roomNumber} onChange={e => setForm(f => ({ ...f, roomNumber: e.target.value }))} />
            <select className="border rounded p-2" value={form.typeId} onChange={e => setForm(f => ({ ...f, typeId: e.target.value }))}>
              <option value="">Select Type</option>
              {roomTypes.map((type) => (
                <option key={type.id} value={type.id}>{type.name}</option>
              ))}
            </select>
            <select className="border rounded p-2" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="AVAILABLE">AVAILABLE</option>
              <option value="OCCUPIED">OCCUPIED</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
            <div className="mt-2">
              <label className="block font-medium mb-1">Room Images</label>
              <input type="file" multiple accept="image/*" onChange={handleImageUpload} disabled={uploading} />
              {uploading && <Loader2 className="animate-spin h-5 w-5 text-primary mt-2" />}
              <RoomImageGallery images={form.images || []} onDelete={handleDeleteImage} />
            </div>
            <div className="mt-2">
              <label className="block font-medium mb-1">Checklist</label>
              <div className="flex flex-wrap gap-2">
                {checklistItems.map(item => (
                  <label key={item.id} className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!form.checklist[item.label]}
                      onChange={() => setForm(f => ({ ...f, checklist: { ...f.checklist, [item.label]: !f.checklist[item.label] } }))}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => setAddEditDialogOpen(false)} variant="outline">Cancel</Button>
            <Button onClick={handleAddEditRoom}>{currentRoom ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Checklist Management Dialog */}
      <Dialog open={checklistDialogOpen} onOpenChange={setChecklistDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Manage Room Checklist Items</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <Input placeholder="Label" value={newChecklistLabel} onChange={e => setNewChecklistLabel(e.target.value)} />
              <Input placeholder="Description (optional)" value={newChecklistDesc} onChange={e => setNewChecklistDesc(e.target.value)} />
              <Button onClick={handleAddChecklistItem}><Plus className="h-4 w-4" />Add</Button>
            </div>
            <ul className="mt-2">
              {checklistItems.map(item => (
                <li key={item.id} className="flex items-center gap-2 bg-gray-100 rounded px-3 py-1 mt-1">
                  <span className="font-medium">{item.label}</span>
                  {item.description && <span className="text-xs text-gray-500 ml-1">({item.description})</span>}
                  <Button size="sm" variant="destructive" onClick={() => handleDeleteChecklistItem(item.id)}><Trash className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
          </div>
          <DialogFooter>
            <Button onClick={() => setChecklistDialogOpen(false)} variant="outline">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Room Details Dialog */}
      <Dialog open={detailsDialogOpen} onOpenChange={setDetailsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Room Details</DialogTitle></DialogHeader>
          {selectedRoom && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg font-bold">Room {selectedRoom.roomNumber}</span>
                <span className="text-sm text-gray-500">{selectedRoom.type?.name}</span>
                <span className={`ml-auto px-2 py-0.5 rounded text-xs font-semibold ${selectedRoom.status === 'AVAILABLE' ? 'bg-green-100 text-green-700' : selectedRoom.status === 'OCCUPIED' ? 'bg-pink-100 text-pink-700' : 'bg-yellow-100 text-yellow-700'}`}>{selectedRoom.status}</span>
              </div>
              <RoomImageGallery images={selectedRoom.images || []} onDelete={url => handleDeleteRoomImage(selectedRoom, url)} />
              <div className="mt-4">
                <h4 className="font-semibold mb-2">Checklist</h4>
                <ul className="flex flex-wrap gap-2">
                  {checklistItems.map(item => (
                    <li key={item.id} className={`px-2 py-0.5 rounded text-xs font-semibold flex items-center gap-1 ${selectedRoom.checklist?.[item.label] ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {item.label}
                      <input
                        type="checkbox"
                        checked={!!selectedRoom.checklist?.[item.label]}
                        onChange={() => handleToggleChecklist(selectedRoom, item.label)}
                        className="ml-1"
                      />
                      {selectedRoom.checklist?.[item.label] && <CheckCircle className="inline h-3 w-3 ml-1" />}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setDetailsDialogOpen(false)} variant="outline">Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
} 
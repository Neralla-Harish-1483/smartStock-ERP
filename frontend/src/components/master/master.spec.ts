import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { MasterItem, MasterService, MasterType } from '../../services/master/master';
import { Master } from './master';

describe('Master', () => {
  let component: Master;
  let fixture: ComponentFixture<Master>;
  let masterService: {
    getMasterTypes: ReturnType<typeof vi.fn>;
    createMasterType: ReturnType<typeof vi.fn>;
    updateMasterType: ReturnType<typeof vi.fn>;
    deleteMasterType: ReturnType<typeof vi.fn>;
    getMasters: ReturnType<typeof vi.fn>;
    createMaster: ReturnType<typeof vi.fn>;
    updateMaster: ReturnType<typeof vi.fn>;
    deleteMaster: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    masterService = {
      getMasterTypes: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      createMasterType: vi.fn().mockReturnValue(of({ status: true, data: { master_type_id: 2 } })),
      updateMasterType: vi.fn().mockReturnValue(of({ status: true })),
      deleteMasterType: vi.fn().mockReturnValue(of({ status: true })),
      getMasters: vi.fn().mockReturnValue(of({ status: true, data: [] })),
      createMaster: vi.fn().mockReturnValue(of({ status: true })),
      updateMaster: vi.fn().mockReturnValue(of({ status: true })),
      deleteMaster: vi.fn().mockReturnValue(of({ status: true })),
    };

    await TestBed.configureTestingModule({
      imports: [Master],
      providers: [
        { provide: MasterService, useValue: masterService },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Master);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('protects manufacturer dropdown types from rename and deletion', () => {
    for (const masterTypeName of [
      'Tax Registration Type',
      'Industry Type',
      'Capacity Unit',
    ]) {
      expect(component.isProtectedMasterType({
        master_type_id: 1,
        master_type_name: masterTypeName,
        master_type_description: '',
        is_active: true,
      })).toBe(true);
    }
  });

  it('creates a master type and reloads the available types', () => {
    component.typeForm.setValue({
      master_type_name: ' Manufacturer Type ',
      master_type_description: ' Types of manufacturers ',
    });

    component.saveMasterType();

    expect(masterService.createMasterType).toHaveBeenCalledWith({
      master_type_name: 'Manufacturer Type',
      master_type_description: 'Types of manufacturers',
    });
    expect(masterService.getMasterTypes).toHaveBeenCalledTimes(2);
  });

  it('adds a dropdown value linked to the selected master type', () => {
    component.selectedMasterTypeId = 2;
    component.itemForm.setValue({
      master_name: 'Food Manufacturer',
      master_code: 'food-mfr',
      master_description: '',
      parent_master_id: null,
    });

    component.saveMasterItem();

    expect(masterService.createMaster).toHaveBeenCalledWith({
      master_type_id: 2,
      master_name: 'Food Manufacturer',
      master_code: 'FOOD-MFR',
      master_description: null,
      parent_master_id: null,
    });
    expect(masterService.getMasters).toHaveBeenCalledWith(2);
  });

  it('links a State master item to its selected Country', () => {
    const countryType = {
      master_type_id: 1,
      master_type_name: 'Country',
      master_type_description: null,
      is_active: true,
    };
    const stateType = {
      master_type_id: 2,
      master_type_name: 'State',
      master_type_description: null,
      is_active: true,
    };
    component.masterTypes = [countryType, stateType];
    masterService.getMasters.mockImplementation((typeId: number) => of({
      status: true,
      data: typeId === countryType.master_type_id
        ? [{
          master_id: 10,
          master_type_id: 1,
          parent_master_id: null,
          master_name: 'India',
          master_code: 'INDIA',
          master_description: null,
          is_active: true,
        }]
        : [],
    }));

    component.openAddMasterItem(stateType);
    component.itemForm.patchValue({
      master_name: 'Karnataka',
      master_code: 'KA',
      parent_master_id: 10,
    });
    component.saveMasterItem();

    expect(masterService.createMaster).toHaveBeenCalledWith({
      master_type_id: 2,
      master_name: 'Karnataka',
      master_code: 'KA',
      master_description: null,
      parent_master_id: 10,
    });
  });

  it('updates the selected master type', () => {
    const type: MasterType = {
      master_type_id: 4,
      master_type_name: 'Packaging',
      master_type_description: 'Packaging types',
      is_active: true,
    };
    component.openEditMasterType(type);
    component.typeForm.patchValue({
      master_type_name: 'Packaging Material',
      master_type_description: 'Packaging materials',
    });

    component.saveMasterType();

    expect(masterService.updateMasterType).toHaveBeenCalledWith(4, {
      master_type_name: 'Packaging Material',
      master_type_description: 'Packaging materials',
    });
  });

  it('opens master types and values in read-only view mode', () => {
    const type: MasterType = {
      master_type_id: 6,
      master_type_name: 'Packaging',
      master_type_description: null,
      is_active: true,
    };
    const item: MasterItem = {
      master_id: 30,
      master_type_id: 6,
      parent_master_id: null,
      master_name: 'Glass',
      master_code: 'GLASS',
      master_description: null,
      is_active: true,
    };

    component.openViewMasterType(type);
    expect(component.typeForm.disabled).toBe(true);
    component.closeTypeModal();

    component.selectedMasterTypeId = 6;
    component.openViewMasterItem(item);
    expect(component.itemForm.disabled).toBe(true);
  });

  it('updates a master item by its original id after its name changes', () => {
    const item: MasterItem = {
      master_id: 20,
      master_type_id: 5,
      parent_master_id: null,
      master_name: 'Carton',
      master_code: 'CARTON',
      master_description: null,
      is_active: true,
    };
    component.selectedMasterTypeId = 5;
    component.masterItems = [item];
    component.openEditMasterItem(item);
    component.itemForm.patchValue({
      master_name: 'Paper Carton',
      master_code: 'PAPER-CARTON',
    });

    component.saveMasterItem();

    expect(masterService.updateMaster).toHaveBeenCalledWith(20, {
      master_type_id: 5,
      master_name: 'Paper Carton',
      master_code: 'PAPER-CARTON',
      master_description: null,
      parent_master_id: null,
    });
  });

  it('deletes a master item only after confirmation', () => {
    const item: MasterItem = {
      master_id: 21,
      master_type_id: 5,
      parent_master_id: null,
      master_name: 'Bottle',
      master_code: 'BOTTLE',
      master_description: null,
      is_active: true,
    };
    component.selectedMasterTypeId = 5;
    component.requestDeleteMasterItem(item);

    expect(masterService.deleteMaster).not.toHaveBeenCalled();
    expect(component.showDeleteConfirmation).toBe(true);

    component.confirmDelete();

    expect(masterService.deleteMaster).toHaveBeenCalledWith(21);
    expect(component.showDeleteConfirmation).toBe(false);
  });

  it('deletes a master type only after confirmation', () => {
    const type: MasterType = {
      master_type_id: 7,
      master_type_name: 'Packaging',
      master_type_description: null,
      is_active: true,
    };
    component.requestDeleteMasterType(type);

    expect(masterService.deleteMasterType).not.toHaveBeenCalled();

    component.confirmDelete();

    expect(masterService.deleteMasterType).toHaveBeenCalledWith(7);
    expect(component.showDeleteConfirmation).toBe(false);
  });

  it('filters master types by name and description', () => {
    component.masterTypes = [
      {
        master_type_id: 1,
        master_type_name: 'Manufacturer Type',
        master_type_description: 'Business category',
        is_active: true,
      },
      {
        master_type_id: 2,
        master_type_name: 'Tax Type',
        master_type_description: 'Tax registration',
        is_active: true,
      },
    ];
    component.masterTypeSearchTerm = 'business';

    expect(component.filteredMasterTypes.map(type => type.master_type_id)).toEqual([1]);
  });

  it('opens a master type detail view and its add-value modal from the plus action', () => {
    const type = {
      master_type_id: 3,
      master_type_name: 'Manufacturer Type',
      master_type_description: null,
      is_active: true,
    };
    masterService.getMasters.mockReturnValue(of({ status: true, data: [] }));

    component.openAddMasterItem(type);

    expect(component.showTypeDetail).toBe(true);
    expect(component.selectedMasterTypeId).toBe(3);
    expect(component.showItemModal).toBe(true);
  });
});
